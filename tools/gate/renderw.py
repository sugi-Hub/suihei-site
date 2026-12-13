import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch();pg=await br.new_page(viewport={"width":1200,"height":866},device_scale_factor=2)
        await pg.goto("file:///home/claude/real/s7.svg");await pg.wait_for_timeout(500)
        await pg.screenshot(path="/home/claude/real/raw7.png");await br.close()
asyncio.run(main())
