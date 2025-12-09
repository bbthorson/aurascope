
from playwright.sync_api import sync_playwright

def verify_layout():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # We need to set state to simulate login, or just hit the page and see if it redirects or shows UI.
        # However, since these are protected pages, they will redirect to login.
        # For layout verification, we can try to verify the /login page (no sidebar)
        # and maybe force a state where we are "logged in" by setting local storage/cookies if possible,
        # but easier is to verify the login page loads without error.

        # Actually, I can use the /verify-ui route which exists in memory description
        # "A /verify-ui route exists to facilitate the testing and verification of UI components"
        # But I moved pages.

        # Let's try to hit /settings. It should redirect to /login.
        page = browser.new_page()
        try:
            page.goto("http://localhost:3000/settings")
            page.wait_for_load_state("networkidle")
            # Should be on login page
            print(f"Current URL: {page.url}")
            page.screenshot(path="verification/settings_redirect.png")

            # Now let's try to mock the session to see the actual layout.
            # The app uses SessionProvider. It checks session.
            # If I can't easily mock auth, I can at least verify the build and file structure was enough.

        except Exception as e:
            print(f"Error: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_layout()
