from playwright.sync_api import sync_playwright
from pathlib import Path
Path('.qa').mkdir(exist_ok=True)
with sync_playwright() as pw:
 for mobile in [False,True]:
  try:b=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
  except Exception:b=pw.chromium.launch()
  p=b.new_page(viewport=dict(width=375 if mobile else 1440,height=740 if mobile else 900),offline=True,has_touch=mobile)
  errors=[]
  p.set_default_timeout(40000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
  p.goto(Path("PELAGOS.html").resolve().as_uri())
  p.wait_for_timeout(420)
  p.mouse.move(40,104)
  p.wait_for_selector('.panorama.rendered canvas')
  print('Three.js',p.locator('.panorama canvas').count(),flush=True)
  assert p.locator('.frame').count()==24
  assert p.locator('.panorama').is_visible()
  assert p.locator('canvas[data-engine^="three.js"]').count()==1
  assert p.locator('output').text_content()=='0 m'
  p.locator('#sound').click()
  p.wait_for_selector('#sound[aria-pressed=true]')
  p.wait_for_selector('#volume:visible')
  p.locator('#volume').focus()
  p.keyboard.press('ArrowDown')
  assert p.locator('#volume').input_value()=='67' and p.evaluate('scrollY')==0
  p.keyboard.press('ArrowUp')
  p.keyboard.press('Escape')
  p.locator('#atlas').click()
  p.locator('dialog [data-open="0"]').click()
  assert p.locator('#heading').inner_text()=='Kambur balina'
  p.keyboard.press('Escape')
  p.locator('#atlas').click()
  p.locator('dialog [data-open="1"]').click()
  assert p.locator('#heading').inner_text()=='Gezgin albatros'
  p.keyboard.press('Escape')
  p.locator('#next').click()
  p.wait_for_function('.27 < Number(document.querySelector(".panorama canvas").dataset.phase) && Number(document.querySelector(".panorama canvas").dataset.phase) < .71')
  p.wait_for_function('Math.abs(scrollY-document.getElementById("yunus").offsetTop)<2')
  p.locator('#sound').click()
  p.wait_for_function("document.querySelector('output').innerText==='1 m'")
  p.locator('[data-open="3"]').click()
  assert p.locator('#heading').inner_text()=='Kum saati yunusu'
  p.keyboard.press('Escape')
  p.locator('#next').click()
  p.wait_for_function('Math.abs(scrollY-document.getElementById("benek").offsetTop)<2')
  p.wait_for_selector('.panorama.rendered canvas')
  p.wait_for_function('document.querySelector("output").innerText==="5 m"')
  assert p.locator('.panorama canvas').is_visible()
  p.locator('#pause').click()
  p.locator('[data-open="4"]').click()
  p.wait_for_function('document.querySelector("dialog img")?.naturalWidth>0')
  p.locator('#swap').click()
  assert p.locator('dialog .archive img').is_visible()
  p.keyboard.press('Escape')
  p.locator('#next').click()
  p.wait_for_function('document.querySelector("output").innerText==="24 m"')
  p.locator('#atlas').click()
  p.fill('#query','FICI')
  assert p.locator('.bookrow:visible').count()==1
  p.locator('.bookrow:visible').click()
  p.wait_for_function('document.querySelector("output").innerText==="615 m"')
  p.wait_for_function("document.querySelector('#kubbe').dataset.rotation==='0.000'")
  box=p.locator('#kubbe [data-art]').bounding_box()
  assert box and box['height']>50
  x,y=box['x']+box['width']*.5,box['y']+box['height']*.5
  p.mouse.move(x,y)
  p.mouse.down()
  p.mouse.move(x+70,y,steps=6)
  p.mouse.up()
  p.wait_for_function("Number(document.querySelector('#kubbe').dataset.rotation)>.1")
  p.mouse.dblclick(x,y)
  p.wait_for_function("document.querySelector('#kubbe').dataset.rotation==='0.000'")
  p.locator('#zone').click()
  p.locator('[data-go="23"]').click()
  p.wait_for_function('document.querySelector("output").innerText==="10.935 m"')
  p.wait_for_function("Number(document.querySelector('.panorama.rendered canvas').dataset.phase)>22.98")
  assert p.locator('.panorama').is_visible()
  p.locator('#journal').click()
  with p.expect_download() as d:p.locator('#save').click()
  assert 'Pelagos' in d.value.suggested_filename
  p.keyboard.press('Escape')
  # The timeline also includes the thirty-eight encounters between main frames.
  assert p.locator('#route').get_attribute('max')=='61'
  samples={2:2,3:4,5:7,6:11,7:15,9:28,10:33,11:39,12:54,14:85,15:125,17:162,18:182,
           20:248,21:278,23:398,24:465,25:538,27:697,28:775,30:896,31:952,
           33:1000,35:1240,37:1590,39:2010,40:2080,42:2660,44:3350,46:3860,
           48:4440,49:4620,51:5100,52:5440,
           55:6890,57:8074,58:9462,60:10641}
  for index,metres in samples.items():
   p.evaluate("""i=>{const route=document.querySelector('#route')
    route.value=i;route.dispatchEvent(new Event('input'))}""",index)
   p.wait_for_function("m=>document.querySelector('output').textContent===m.toLocaleString('tr-TR')+' m'",arg=metres)
   p.locator('#sighting button').click()
   assert p.locator('#sighting b').text_content()==p.locator('#heading').inner_text()
   assert p.locator('dialog .live-frame canvas').is_visible()
   p.keyboard.press('Escape')
  p.locator('#return').click()
  p.wait_for_function('scrollY===0')
  for i in range(21):
   if i in (0,1,2):
    p.locator('#atlas').click()
    p.locator(f'dialog [data-open="{i}"]').click()
    assert p.locator('#heading').inner_text()==['Kambur balina','Gezgin albatros','Yengeç yiyen fok'][i]
    p.keyboard.press('Escape')
    continue
   p.locator('[data-open="'+str(i)+'"]').evaluate("btn=>scrollTo(0,btn.closest('.frame').offsetTop)")
   p.wait_for_timeout(100)
   if i>=5:
    p.wait_for_function("n=>document.querySelector('.frame[data-index=\"'+n+'\"]').dataset.rotation!==undefined",arg=i)
    assert p.locator('.panorama.rendered canvas').is_visible()
   p.locator('[data-open="'+str(i)+'"]').click()
   if p.locator('figure img').count():
    p.wait_for_function('document.querySelector("dialog img")?.naturalWidth>0')
   else:assert p.locator('dialog .live-frame canvas').count()==1
   p.keyboard.press('Escape')
  p.locator('#pause').click()
  p.keyboard.press('ArrowDown')
  p.wait_for_function('document.querySelector("output").innerText==="10.935 m"')
  p.wait_for_function("Number(document.querySelector('.panorama.rendered canvas').dataset.phase)>22.98")
  print('mobile' if mobile else 'desktop','depth',p.locator('output').inner_text(),'errors',errors[:3])
  assert not errors
  p.close()
  b.close()
