import { test, expect } from '@playwright/test';

test.describe('INTAM SOLUTIONS — E2E Smoke & Form Validation', () => {
  test('homepage loads with hero CTA and zero uncaught page errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /building the future/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /start a project/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('contact page validates empty submission client-side', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByRole('heading', { name: /get in touch/i })).toBeVisible();
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByText('Name is required')).toBeVisible();
    await expect(page.getByText('Invalid email address')).toBeVisible();
  });

  test('register page validates mismatched passwords', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('First Name').fill('QA');
    await page.getByLabel('Last Name').fill('Tester');
    await page.getByLabel('Email Address').fill('qa@intam.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByLabel('Confirm Password').fill('Mismatch123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText('Passwords do not match')).toBeVisible();
  });
});
