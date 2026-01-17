import time
from playwright.sync_api import sync_playwright

def verify_calibration_page():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        context = browser.new_context()
        page = context.new_page()

        try:
            # Navigate to calibration page
            page.goto("http://localhost:3000/calibration")

            # PHASE 1
            # Fill date - ensure trigger change event
            # Playwright fill triggers events, but date input might be tricky.
            # user.birthDate is set on change.

            # Try setting value directly via JS if fill fails to trigger state update?
            # Or just type it.

            date_input = page.locator('input[type="date"]')
            date_input.fill('2000-01-01')

            # Debug: check if button is enabled
            begin_btn = page.locator('button:has-text("BEGIN ALIGNMENT")')

            # Wait for state to update
            time.sleep(1)

            if begin_btn.is_disabled():
                print("Button still disabled. Trying to force event on date input.")
                date_input.evaluate("e => { e.value = '2000-01-01'; e.dispatchEvent(new Event('change', { bubbles: true })); }")
                time.sleep(1)

            if begin_btn.is_disabled():
                 print("Button STILL disabled. taking screenshot.")
                 page.screenshot(path="verification/debug_phase1.png")
            else:
                 print("Button enabled. Clicking...")
                 begin_btn.click()

            # Wait for Phase 2
            page.wait_for_selector('input[type="range"]', timeout=5000)

            time.sleep(1) # Wait for animation

            # SCREENSHOT 1: Sliders and Hold Button
            page.screenshot(path="verification/calibration_phase2.png")
            print("Screenshot taken: verification/calibration_phase2.png")

            # Verify Sliders have aria-label/labelled-by
            sliders = page.locator('input[type="range"]').all()
            for i, slider in enumerate(sliders):
                label_id = slider.get_attribute("aria-labelledby")
                if label_id:
                    label_el = page.locator(f"#{label_id}")
                    print(f"Slider {i} has aria-labelledby={label_id}, text='{label_el.text_content()}'")

                aria_valuetext = slider.get_attribute("aria-valuetext")
                print(f"Slider {i} has aria-valuetext='{aria_valuetext}'")

            # Verify Hold Button Accessibility
            hold_btn = page.locator('div[role="button"]')
            if hold_btn.count() > 0:
                print("Hold button found with role='button'")
                print(f"Label: {hold_btn.get_attribute('aria-label')}")
                print(f"TabIndex: {hold_btn.get_attribute('tabindex')}")

                svg_progress = hold_btn.locator('svg[role="progressbar"]')
                if svg_progress.count() > 0:
                    print("SVG has role='progressbar'")
                    print(f"aria-valuenow: {svg_progress.get_attribute('aria-valuenow')}")
                else:
                    print("SVG does NOT have role='progressbar'")
            else:
                print("Hold button NOT found")

            # Test Keyboard Interaction
            hold_btn.focus()
            page.keyboard.down("Space")
            time.sleep(1)

            val_now = float(svg_progress.get_attribute("aria-valuenow"))
            print(f"Progress after holding space for 1s: {val_now}")

            if val_now > 0:
                print("Keyboard interaction successful: Progress increased.")
            else:
                print("Keyboard interaction failed: Progress did not increase.")

            page.keyboard.up("Space")
            time.sleep(0.5)
            val_reset = float(svg_progress.get_attribute("aria-valuenow"))
            print(f"Progress after release: {val_reset}")

        except Exception as e:
            print(f"Error: {e}")
            page.screenshot(path="verification/error.png")
        finally:
            browser.close()

if __name__ == "__main__":
    verify_calibration_page()
