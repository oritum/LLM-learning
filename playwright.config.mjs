import {defineConfig} from '@playwright/test'

export default defineConfig({
  testDir:'tests',
  fullyParallel:true,
  reporter:'list',
  use:{
    // A control that is not there should fail the test soon, not after the whole time limit.
    actionTimeout:5000,
    screenshot:'only-on-failure',
    contextOptions:{reducedMotion:'reduce'}
  }
})
