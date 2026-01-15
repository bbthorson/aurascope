from playwright.sync_api import sync_playwright, expect

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            page.goto("http://localhost:3000/login")

            # Wait for the main heading to ensure page load
            expect(page.get_by_role("heading", name="Welcome to Aurascopes")).to_be_visible(timeout=10000)

            # Check for the @ symbol using a specific locator for the span
            # The span has 'text-muted-foreground' class and contains '@'
            at_symbol = page.locator("span", has_text="@").first
            expect(at_symbol).to_be_visible()

            # Check the input field
            input_field = page.get_by_placeholder("your-handle.bsky.social")
            expect(input_field).to_be_visible()

            # Check computed padding
            padding_left = input_field.evaluate("el => getComputedStyle(el).paddingLeft")
            print(f"Padding Left: {padding_left}")

            if padding_left == "28px":
                print("SUCCESS: Input has correct padding (28px).")
            else:
                print(f"FAILURE: Input padding is {padding_left}, expected 28px.")
                exit(1)

            page.screenshot(path="verification/login_ux_verified.png")
            print("Verification successful, screenshot saved.")

        except Exception as e:
            print(f"Verification failed: {e}")
            page.screenshot(path="verification/error_fixed.png")
            exit(1)
        finally:
            browser.close()

if __name__ == "__main__":
    run()
