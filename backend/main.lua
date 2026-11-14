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
    return (url or ""):match("^https://([^/:?#]+)")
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
