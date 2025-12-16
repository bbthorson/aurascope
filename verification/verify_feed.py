
from playwright.sync_api import sync_playwright
import time

def verify_social_feed():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Note: The server is running on localhost:3000
        # However, the app requires authentication.
        # We need to see if we can bypass auth or if there is a public page.
        # But 'SocialFeed' is in Dashboard which is protected.
        # I can try to use /verify-ui if it exposes SocialFeed.

        # Let's check /verify-ui first as memory mentioned it.
        page = browser.new_page()
        try:
            page.goto("http://localhost:3000/verify-ui")
            # Wait for content to load
            time.sleep(5)
            page.screenshot(path="verification/verify_ui.png")
            print("Screenshot saved to verification/verify_ui.png")

            # If SocialFeed is not there, we might need to mock it or just verify the code logic via unit test.
            # But the instructions say "If your changes introduce any user-visible modifications...".
            # The modification IS user visible (progressive loading).

        except Exception as e:
            print(f"Error: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_social_feed()
