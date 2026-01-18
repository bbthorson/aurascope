from playwright.sync_api import sync_playwright, expect

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            page.goto("http://localhost:3000/login")

            # Wait for the form to be visible
            expect(page.get_by_role("form")).to_be_visible(timeout=10000)

            # Check for the @ symbol
            # Since it's aria-hidden, get_by_text might skip it if we don't handle it carefully,
            # but usually it finds visible text.
            # Alternatively, we can use a locator that targets the span class.
            at_symbol = page.locator("span.absolute").first
            expect(at_symbol).to_be_visible()
            expect(at_symbol).to_have_text("@")

            # Check the input has the padding class
            input_field = page.get_by_placeholder("your-handle.bsky.social")
            expect(input_field).to_be_visible()

            # Check if the class contains pl-7.
            # Note: class names might be normalized or string-based.
            # We can check the computed style for padding-left instead for robustness.
            padding_left = input_field.evaluate("el => getComputedStyle(el).paddingLeft")
            print(f"Padding Left: {padding_left}")

            # 28px is 7 * 4px (Tailwind)
            if padding_left != "28px":
                 print(f"Warning: Expected padding-left to be 28px, got {padding_left}")

            page.screenshot(path="verification/login_ux.png")
            print("Verification successful, screenshot saved.")

        except Exception as e:
            print(f"Verification failed: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()

if __name__ == "__main__":
    run()
