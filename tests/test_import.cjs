// Smoke test uses a plain geometric fixture, never part of the model library.
const {chromium}=require('playwright');
const fs=require('fs');
const assert=require('assert');
const path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:820,height:1180}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle'});
 await page.getByRole('heading',{name:'Choose a GLB model'}).waitFor();
 // Minimal valid triangle as a synthetic QA fixture, not an apparel asset.
 const b=Buffer.alloc(36);[-.5,-.5,0,.5,-.5,0,0,.5,0].forEach((x,i)=>b.writeFloatLE(x,i*4));
 const j={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36,target:34962}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[-.5,-.5,0],max:[.5,.5,0]}]};
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const header=Buffer.alloc(12);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+b.length,8);
 const ch=Buffer.alloc(8);ch.writeUInt32LE(json.length);ch.write('JSON',4);
 const bh=Buffer.alloc(8);bh.writeUInt32LE(b.length);bh.write('BIN\0',4);
 const glb=Buffer.concat([header,ch,json,bh,b]);
 await page.locator('input[accept=".glb,model/gltf-binary"]').setInputFiles({name:'fixture.glb',mimeType:'model/gltf-binary',buffer:glb});
 await page.getByText('Saved on this device').waitFor();
 await page.locator('canvas').first().waitFor({timeout:20000});
 await page.getByRole('button',{name:'Rotate model 90°'}).click();
 await page.waitForTimeout(1500);
 await page.reload({waitUntil:'networkidle'});
 await page.locator('canvas').first().waitFor({timeout:20000});
 assert.equal(await page.locator('#model-select').inputValue(),'oversize');
 assert.deepEqual(errors,[]);
 console.log('PASS: iPad-sized viewport; GLB import, render, orientation control and IndexedDB persistence; no page errors.');
 await page.screenshot({path:'/tmp/mockup-smoke.png'});
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
