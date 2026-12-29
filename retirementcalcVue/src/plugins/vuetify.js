/**
 * plugins/vuetify.js
 *
 * Framework documentation: https://vuetifyjs.com
 */

// Styles
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

// Composables
import { createVuetify } from 'vuetify'

export const THEME_STORAGE_KEY = 'rc-theme'

// The saved choice wins; the default stays dark, as the site has always been.
const savedTheme = (() => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY)
  } catch {
    return null
  }
})()

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  theme: {
    defaultTheme: savedTheme === 'light' ? 'light' : 'dark',
    themes: {
      dark: {
        dark: true,
        colors: {
          background: '#0E1116',
          surface: '#161B22',
          primary: '#4DB6AC',
          secondary: '#90CAF9',
          success: '#66BB6A',
          warning: '#FFA726',
          error: '#EF5350',
          info: '#42A5F5',
        },
      },
      light: {
        dark: false,
        colors: {
          background: '#F4F6F8',
          surface: '#FFFFFF',
          primary: '#00897B',
          secondary: '#1976D2',
          success: '#2E7D32',
          warning: '#EF6C00',
          error: '#C62828',
          info: '#1565C0',
        },
      },
    },
  },
})
