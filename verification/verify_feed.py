
from playwright.sync_api import sync_playwright
import time

def verify_dashboard():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Grant permissions to avoid notification prompts
        context = browser.new_context(permissions=['notifications'])
        page = context.new_page()

        # Set viewport
        page.set_viewport_size({"width": 1280, "height": 800})

        # Navigate to the dashboard (using verify-ui as it bypasses login for components)
        # However, DashboardClient is stateful and needs context.
        # But our change is in DashboardClient.tsx which is used in /dashboard.
        # We need to log in or simulate a session.
        # Let's try /verify-ui first to see if it renders SocialFeed (which we didn't change, but we changed DashboardClient which uses FeedManager)
        # Actually, /verify-ui uses SocialFeed directly, not DashboardClient.
        # So to verify DashboardClient changes, we need to go to /dashboard.

        # But /dashboard requires login.
        # We can try to mock the session in browser storage.

        # NOTE: Since we don't have real creds, we might get redirected to login.
        # Let's see if we can check /login page is up at least, or check if we can bypass auth.

        try:
            page.goto("http://localhost:3000/dashboard")
            time.sleep(5) # Wait for redirects

            # If we are at login, we can't easily verify the feed aggregation without real creds.
            # But we can verify the code compiles and runs.

            page.screenshot(path="verification/dashboard_attempt.png")
            print("Screenshot taken at verification/dashboard_attempt.png")

        except Exception as e:
            print(f"Error: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_dashboard()
