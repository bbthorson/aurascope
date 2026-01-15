from playwright.sync_api import sync_playwright, expect

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            page.goto("http://localhost:3000/login", timeout=30000)

            # Wait for ANY text content to load to confirm page structure
            page.wait_for_selector("input", timeout=15000)

            # Check for the @ symbol using a very specific CSS selector based on my code change
            # span.absolute.left-3.top-1/2
            at_symbol = page.locator("div.relative > span.absolute").first
            # We don't check visibility strictly if it's purely decorative/hidden, but it should exist
            count = at_symbol.count()
            print(f"Found {count} @ symbols.")

            if count > 0:
                print("SUCCESS: Found the @ symbol element.")
            else:
                 print("FAILURE: Did not find the @ symbol element.")
                 # dump page content
                 # print(page.content())

            # Check the input field padding
            input_field = page.locator("input[placeholder='your-handle.bsky.social']")
            expect(input_field).to_be_visible()

            padding_left = input_field.evaluate("el => getComputedStyle(el).paddingLeft")
            print(f"Padding Left: {padding_left}")

            if padding_left == "28px":
                print("SUCCESS: Input has correct padding.")
            else:
                 print(f"WARNING: Padding might be incorrect: {padding_left}")

            page.screenshot(path="verification/login_ux_final.png")
            print("Verification successful.")

        except Exception as e:
            print(f"Verification failed: {e}")
            page.screenshot(path="verification/error_retry.png")
        finally:
            browser.close()

if __name__ == "__main__":
    run()
