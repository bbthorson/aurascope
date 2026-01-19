from playwright.sync_api import sync_playwright

def verify_login_validation():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        try:
            # Go to login page
            page.goto("http://localhost:3000/login")

            # Wait for input
            page.wait_for_selector("input[name='identifier']")

            # Fill with invalid handle containing @
            page.fill("input[name='identifier']", "@alice.bsky.social")

            # Click submit
            page.click("button[type='submit']")

            # Wait for error message (validation is client-side so it should be fast)
            # The schema message is "Please enter the handle without the @ symbol"
            page.wait_for_selector("text=Please enter the handle without the @ symbol")

            # Take screenshot
            page.screenshot(path="verification/login_error.png")
            print("Screenshot taken: verification/login_error.png")

        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_login_validation()
