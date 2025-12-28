
from playwright.sync_api import sync_playwright
import time

def verify_calibration(page):
    print("Navigating to calibration page...")
    # Navigate to calibration page. Note: in dev, we might be redirected to login.
    # We can try to simulate a logged-in state or just view the calibration page if it's public.
    # Looking at middleware or page logic, it seems we might need auth.
    # However, let's try accessing it directly.

    page.goto("http://localhost:3000/calibration")

    # Wait for content to load
    page.wait_for_timeout(5000)

    # Check if we are redirected to login
    if "login" in page.url:
        print("Redirected to login. Attempting to login...")
        # Pre-filled credentials might be there if env vars are set, but let's assume we need to type or it's dev mode.
        # Actually, let's just use the mock data approach if possible, or bypass auth.
        # But for now, let's see if we can just take a screenshot of where we land.
        pass

    # We are looking for the text "Reflecting your" and the safe HTML rendering.
    # To test phase 2, we need to pass phase 1.

    # Fill Phase 1
    print("Filling Phase 1...")
    page.fill('input[type="date"]', '2000-01-01')
    page.fill('input[type="time"]', '12:00')
    page.fill('input[placeholder="City or Zip"]', '12345')

    # Click Begin Alignment
    # The button is disabled until date is filled.
    page.wait_for_timeout(1000)

    # Click the button with "Begin Alignment" text
    page.click('button:has-text("BEGIN ALIGNMENT")')

    # Wait for Phase 2 transition
    print("Waiting for Phase 2...")
    page.wait_for_timeout(2000)

    # Now we should see the text "Reflecting your Capricorn nature." (or whatever sign 2000-01-01 is -> Capricorn)
    # And the element energy text which we refactored.

    print("Taking screenshot...")
    page.screenshot(path="verification/calibration_phase2.png")

    # Verify text content exists
    content = page.content()
    if "The stars gave you" in content and "energy." in content:
        print("SUCCESS: Found refactored text content.")
    else:
        print("FAILURE: Could not find refactored text content.")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            verify_calibration(page)
        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()
