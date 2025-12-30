from playwright.sync_api import sync_playwright

def verify_grimoire_empty_state():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            page.goto("http://localhost:3000/verify-ui")

            # Wait for the dialog to be visible (it is defaultOpen, but just in case)
            page.wait_for_selector("text=Your Grimoire awaits", timeout=10000)

            # Take a screenshot of the dialog content
            # We can select the dialog content directly if possible, or just the page
            page.screenshot(path="verification/grimoire_empty_state.png")
            print("Screenshot saved to verification/grimoire_empty_state.png")

        except Exception as e:
            print(f"Error: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_grimoire_empty_state()
