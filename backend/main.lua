local logger     = require("logger")
local millennium = require("millennium")
local http       = require("http")
local fs         = require("fs")
local utils      = require("utils")

-- Response encoding for http_get: "<status>\n<body>" (no JSON module in the Lua VM).
local function encode_response(status, body)
    return tostring(status) .. "\n" .. (body or "")
end

-- Only these hosts may be fetched (public, key-less Steam endpoints).
local ALLOWED_HOSTS = {
    ["store.steampowered.com"] = true,
    ["api.steampowered.com"]   = true,
    ["steamcommunity.com"]     = true,
}

local MAX_FILES = 200000

local function data_dir()
    local base = utils.getenv("APPDATA") or millennium.get_install_path()
    return fs.join(base, "NativeShortcuts")
end

local function state_path()
    return fs.join(data_dir(), "state.json")
end

local function host_of(url)
    url = url or ""
    if url:find("@", 1, true) then return nil end -- no user-info tricks
    return url:match("^https://([^/:?#]+)")
end

-- SteamGridDB: API calls carry the user's key; images come from its CDN only.
local SGDB_API = "www.steamgriddb.com"
local SGDB_CDN = "cdn2.steamgriddb.com"

local B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local function base64(data)
    local out, n = {}, #data
    for i = 1, n, 3 do
        local a, b, c = data:byte(i, i + 2)
        local v = a * 65536 + (b or 0) * 256 + (c or 0)
        local c1 = math.floor(v / 262144) % 64
        local c2 = math.floor(v / 4096) % 64
        local c3 = math.floor(v / 64) % 64
        local c4 = v % 64
        out[#out + 1] = B64:sub(c1 + 1, c1 + 1) .. B64:sub(c2 + 1, c2 + 1)
            .. (b and B64:sub(c3 + 1, c3 + 1) or "=") .. (c and B64:sub(c4 + 1, c4 + 1) or "=")
    end
    return table.concat(out)
end

-- Millennium's http module returns bodies as C strings (cut at the first NUL byte), so images
-- are downloaded with Windows' URLDownloadToFileW straight to disk and read back with io (binary-safe).
local ffi = require("ffi")
ffi.cdef [[
    int MultiByteToWideChar(unsigned int cp, unsigned long flags, const char* s, int n, wchar_t* out, int outn);
    long URLDownloadToFileW(void* caller, const wchar_t* url, const wchar_t* file, unsigned long reserved, void* cb);
]]
local urlmon = ffi.load("urlmon")

local function wide(s)
    local n = ffi.C.MultiByteToWideChar(65001, 0, s, -1, nil, 0)
    local buf = ffi.new("wchar_t[?]", n)
    ffi.C.MultiByteToWideChar(65001, 0, s, -1, buf, n)
    return buf
end

local function download_to(url, path)
    if host_of(url) ~= SGDB_CDN then return false end
    if fs.exists(path) then fs.remove(path) end
    local hr = urlmon.URLDownloadToFileW(nil, wide(url), wide(path), 0, nil)
    if hr ~= 0 then
        logger:warn(string.format("download failed (0x%08x): %s", hr % 0x100000000, url))
        return false
    end
    return fs.exists(path)
end

local function read_binary(path)
    local f = io.open(path, "rb")
    if not f then return nil end
    local data = f:read("*a")
    f:close()
    return data
end

local function get_image(url)
    local dir = data_dir()
    if not fs.exists(dir) then fs.create_directories(dir) end
    local tmp = fs.join(dir, "download.tmp")
    if not download_to(url, tmp) then return nil end
    local body = read_binary(tmp)
    fs.remove(tmp)
    if not body or #body == 0 then return nil end
    return body
end

---@ffi
--- SteamGridDB API v2 GET; path like "/games/steam/620". Returns "<status>\n<body>".
---@param path string
---@param key string
---@return string
function sgdb_get(path, key)
    if type(path) ~= "string" or not path:match("^/[%w/%%%-_?=&,.]*$") or type(key) ~= "string" or key == "" then
        return encode_response(0, "")
    end
    local res, err = http.get("https://" .. SGDB_API .. "/api/v2" .. path, {
        timeout = 20,
        user_agent = "NativeShortcuts",
        headers = { ["Authorization"] = "Bearer " .. key },
    })
    if not res then
        logger:warn("sgdb_get failed: " .. tostring(err))
        return encode_response(0, "")
    end
    return encode_response(res.status, res.body)
end

---@ffi
--- Downloads a SteamGridDB CDN image and returns it base64-encoded ("" on failure).
---@param url string
---@return string
function image_base64(url)
    local body = get_image(url)
    return body and base64(body) or ""
end

---@ffi
--- Downloads a SteamGridDB CDN icon to the plugin's data folder; returns the file path ("" on failure).
---@param shortcut_id string
---@param url string
---@param ext string
---@return string
function save_icon(shortcut_id, url, ext)
    if not tostring(shortcut_id):match("^%d+$") or (ext ~= "png" and ext ~= "jpg") then return "" end
    local dir = fs.join(data_dir(), "icons")
    if not fs.exists(dir) then fs.create_directories(dir) end
    local path = fs.join(dir, tostring(shortcut_id) .. "." .. ext)
    return download_to(url, path) and path or ""
end

---@ffi
---@param url string
---@return string
function http_get(url)
    local host = host_of(url)
    if not host or not ALLOWED_HOSTS[host:lower()] then
        return encode_response(0, "")
    end
    local res, err = http.get(url, { timeout = 20, user_agent = "Mozilla/5.0 NativeShortcuts" })
    if not res then
        logger:warn("http_get failed: " .. tostring(err))
        return encode_response(0, "")
    end
    return encode_response(res.status, res.body)
end

---@ffi
---@return string
function read_state()
    local main = state_path()
    if fs.exists(main) then
        local content, err = utils.read_file(main)
        if content then return content end
        -- Exists but unreadable (locked by AV/OneDrive...): report as corrupt, never as "empty",
        -- so the frontend backs it up instead of silently starting over.
        logger:error("read_state: cannot read " .. main .. ": " .. tostring(err))
        return "\1unreadable"
    end
    -- A write interrupted between its two renames leaves the last good state in .old or .tmp.
    for _, suffix in ipairs({ ".old", ".tmp" }) do
        local alt = main .. suffix
        if fs.exists(alt) then
            local content = utils.read_file(alt)
            if content and content ~= "" then
                logger:warn("read_state: recovered from " .. alt)
                return content
            end
        end
    end
    return ""
end

---@ffi
---@param json string
---@return boolean
function write_state(json)
    local dir = data_dir()
    if not fs.exists(dir) then fs.create_directories(dir) end
    local tmp = state_path() .. ".tmp"
    local ok, err = utils.write_file(tmp, json)
    if not ok then
        logger:error("write_state failed: " .. tostring(err))
        return false
    end
    -- Never delete the current file before the new one is in place:
    -- state.json -> state.json.old, tmp -> state.json, then drop .old (or roll back).
    local main, old = state_path(), state_path() .. ".old"
    local function ok_(v) return v ~= nil and v ~= false end
    if fs.exists(old) then fs.remove(old) end
    local had_main = fs.exists(main)
    if had_main and not ok_(fs.rename(main, old, false)) then
        logger:error("write_state: cannot move current state aside")
        return false
    end
    if not ok_(fs.rename(tmp, main, false)) then
        logger:error("write_state: cannot move new state into place, rolling back")
        if had_main then fs.rename(old, main, false) end
        return false
    end
    if had_main then fs.remove(old) end
    return true
end

---@ffi
---@return boolean
function backup_state()
    if not fs.exists(state_path()) then return false end
    local bak = state_path() .. ".bak"
    if fs.exists(bak) then fs.remove(bak) end
    local ok = fs.copy(state_path(), bak, false)
    return ok ~= nil and ok ~= false
end

local function is_drive_root(path)
    return path:match("^%a:[\\/]*$") ~= nil
end

---@ffi
---@param path string
---@return number
function folder_size(path)
    if type(path) ~= "string" or path == "" or is_drive_root(path) or not fs.is_directory(path) then
        return -1
    end
    local total, seen = 0, 0
    local stack = { path }
    while #stack > 0 do
        local dir = table.remove(stack)
        local entries = fs.list(dir)
        if entries then
            for _, e in ipairs(entries) do
                seen = seen + 1
                if seen > MAX_FILES then return -1 end
                if e.is_symlink then
                    -- skip: avoids loops and double counting
                elseif e.is_directory then
                    stack[#stack + 1] = e.path
                elseif e.is_file then
                    total = total + (e.size or fs.file_size(e.path) or 0)
                end
            end
        end
    end
    return total
end

local function on_load()
    logger:info("Native Shortcuts loaded (Millennium " .. millennium.version() .. "), data: " .. data_dir())
    millennium.ready()
end

local function on_unload()
    logger:info("Native Shortcuts unloaded")
end

return {
    on_load = on_load,
    on_unload = on_unload,
}
