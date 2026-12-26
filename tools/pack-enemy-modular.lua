-- Repack only the exported body sheets. A second band preserves authored fingers
-- at the grip depth without resampling the underlying sprite.
local root=assert(app.params.dir,'dir is required')
local skin={}
for hex in ('262336 48532e 809337 b9c951 e8ea81 201e30 273d36 416042 70884a abc269'):gmatch('%x%x%x%x%x%x') do
 skin[tonumber(hex,16)]=true
end
local rgba=app.pixelColor
local function read(path)
 local f=assert(io.open(path,'r'))
 local value=json.decode(f:read('*a'));f:close()
 return value
end
for _,name in ipairs{'clips','skills'} do
 local file=root..'/'..name..'.json'
 local atlas=read(file)
 for key,kit in pairs(atlas) do
  for _,clip in pairs(kit.states) do
   for _,sheet in ipairs(clip.sheets) do
    if not sheet.trim then
     local png=root..'/'..key..'-'..sheet.file
     local full=Image{fromFile=png}
     local x0,y0,x1,y1=kit.width,kit.height,0,0
     local tiles={}
     for n=0,sheet.count-1 do
      local tile=Image(full,Rectangle(n*kit.width,0,kit.width,kit.height))
      tiles[n+1]=tile
      local box=tile:shrinkBounds()
      if box.width>0 then
       x0=math.min(x0,box.x);y0=math.min(y0,box.y)
       x1=math.max(x1,box.x+box.width);y1=math.max(y1,box.y+box.height)
      end
     end
     local w,h=x1-x0,y1-y0
     assert(w>0 and h>0,png)
     local body=Image(w*sheet.count,h*2,ColorMode.RGB)
     for i,tile in ipairs(tiles) do
      local left=(i-1)*w
      body:drawImage(Image(tile,Rectangle(x0,y0,w,h)),Point(left,0))
      local pose=clip.poses[sheet.first+i-1]
      local p=pose and pose.skeleton
      if p then
       local big=pose.head and kit.height>250 and not key:find('goblin')
       local radius=big and 6 or 4
       for _,grip in ipairs{p.main,p.off} do
        for y=math.max(y0,grip[2]-radius),math.min(y1-1,grip[2]+radius) do
         for x=math.max(x0,grip[1]-radius),math.min(x1-1,grip[1]+radius) do
          if (x-grip[1])^2+(y-grip[2])^2<=radius^2 then
           local color=tile:getPixel(x,y)
           local code=rgba.rgbaR(color)*65536+rgba.rgbaG(color)*256+rgba.rgbaB(color)
           if rgba.rgbaA(color)>0 and skin[code] then body:drawPixel(left+x-x0,h+y-y0,color) end
          end
         end
        end
       end
      end
     end
     body:saveAs(png)
     sheet.trim={x0,y0,w,h}
    end
   end
  end
 end
 local f=assert(io.open(file,'w'));f:write(json.encode(atlas));f:close()
 print('Packed '..name)
end
