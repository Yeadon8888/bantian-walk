import {defineConfig} from '@playwright/test'
const baseURL = process.env.SITE || 'http://127.0.0.1:4197/'
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.ts',timeout:85000,
 expect:{timeout:11000},workers:1,retries:0,
 use:{
   channel:process.env.CHROMIUM==='bundled'?undefined:'chrome',
   baseURL,viewport:{width:1366,height:812},acceptDownloads:true,
   launchOptions:{args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader',...(process.env.BROWSER_DIRECT?['--no-proxy-server']:[])]},
   actionTimeout:15000,screenshot:'only-on-failure'
 },
 webServer:process.env.SITE?undefined:{command:'npm run preview -- --strictPort',url:baseURL,reuseExistingServer:true},
})
