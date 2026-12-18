-- Aseprite -b --script-param assets=<art assets directory> --script scripts/export-aim.lua
-- Extract existing pixels only. Each pose occupies four adjacent 100px cells.
local dir=assert(app.params.assets)
local out=app.fs.filePath(app.fs.filePath(debug.getinfo(1,'S').source:sub(2)))..'/src/assets/characters/'
local sheet=Image(800,1300)
local index={}
local row=0
for _,group in ipairs{'ranged','magic'} do
 local s=app.open(dir..'/character-'..group..'.aseprite')
 for _,tag in ipairs(s.tags) do
  local name=tag.name
  if name~='crossbow_reload' and name~='staff_rest' and name~='staff_carry' then
   index[name]=row
   for f=tag.fromFrame.frameNumber,tag.toFrame.frameNumber do
    assert(row<26)
    local function paste(j,k)
     local cel=assert(s.layers[j]:cel(f))
     sheet:drawImage(cel.image,Point((row%2*4+k)*100+cel.position.x,(row//2)*100+cel.position.y))
    end
    for j=1,15 do
     paste(j,j<=3 and 0 or j>=13 and 3 or 1)
     if j==6 or j==12 then paste(j,2) end
    end
    row=row+1
   end
  end
 end
 s:close()
end
sheet:saveAs(out..'aim.png')
local file=assert(io.open(out..'aim.json','w'))
file:write(json.encode(index)) file:close()
