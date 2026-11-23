"""Run against a minted test account, first without membership, then as client/staff.

Usage: python3 src/test/commercial-plans-access.integration.py denied|allowed
The test account and its membership are provisioned separately; no data is written.
"""
import asyncio
import json
import os
import sys
from playwright.async_api import async_playwright


async def main():
    expected = sys.argv[1]
    assert expected in ("denied", "allowed")
    with open(os.path.expanduser("~/.cache/lovable-auth/session.json")) as file:
        minted = json.load(file)
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1280, "height": 1800})
        page = await context.new_page()
        await page.goto("http://localhost:8080", wait_until="networkidle")
        await page.evaluate("([k,v]) => localStorage.setItem(k,v)", [minted["storage_key"], json.dumps(minted["session"])])
        await page.reload(wait_until="networkidle")
        result = await page.evaluate("""async () => {
            const { supabase } = await import('/src/integrations/supabase/client.ts');
            const { data: auth, error: authError } = await supabase.auth.getUser();
            if (authError || !auth.user) throw new Error('Test session unavailable');
            const { data, error } = await supabase.from('commercial_plans').select('id');
            if (error) throw new Error('Catalogue request failed');
            return data.length;
        }""")
        if expected == "denied":
            assert result == 0, "Unauthorized account can read the commercial catalogue"
        else:
            assert result > 0, "Authorized staff cannot read the existing catalogue"
            await page.goto("http://localhost:8080/planos", wait_until="networkidle")
            await page.get_by_role("heading", name="Planos Digital Studio", exact=True).wait_for()
            assert await page.locator("main h3").count() > 0, "Authorized catalogue page is empty"
        print(f"Commercial catalogue access: {expected}, verified")
        await browser.close()


asyncio.run(main())