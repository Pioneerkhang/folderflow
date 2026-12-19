/** @type {import('tailwindcss').Config} */
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': '#102A43',
        'on-primary': '#FFFFFF',
        'primary-container': '#E9F1FF',
        'on-primary-container': '#102A43',
        'secondary': '#565F6B',
        'on-secondary': '#FFFFFF',
        'secondary-container': '#EAECEF',
        'on-secondary-container': '#2D3136',
        'background': '#F6F7F9',
        'on-background': '#0B1C30',
        'surface': '#F6F7F9',
        'surface-container-lowest': '#FFFFFF',
        'surface-container-low': '#F1F3F6',
        'surface-container': '#EAECEF',
        'surface-container-high': '#E2E5EB',
        'on-surface': '#0B1C30',
        'surface-variant': '#E0E2EA',
        'on-surface-variant': '#43474D',
        'outline': '#74777E',
        'outline-variant': '#DCE0E6',
        'success': '#006C4A',
        'on-success': '#FFFFFF',
        'success-container': '#E6F7F0',
        'on-success-container': '#002114',
        'success-dot': '#059669',
        'warning': '#904D00',
        'on-warning': '#FFFFFF',
        'warning-container': '#FEF3C7',
        'on-warning-container': '#2F1500',
        'warning-dot': '#D97706',
        'error': '#BF0715',
        'on-error': '#FFFFFF',
        'error-container': '#FEE2E2',
        'on-error-container': '#93000B',
        'error-dot': '#DC2626',
        'error-tint': '#FEF2F2'
      },
      borderRadius: {
        'sm': '4px',
        'DEFAULT': '6px',
        'md': '8px',
        'lg': '12px',
        'full': '9999px'
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'section': '32px',
        'page-margin': '20px'
      },
      fontFamily: {
        'headline': ['"Afacad Flux"', 'system-ui', '-apple-system', 'sans-serif'],
        'title': ['"Commissioner"', 'system-ui', '-apple-system', 'sans-serif'],
        'body': ['"Commissioner"', 'system-ui', '-apple-system', 'sans-serif'],
        'label': ['"Commissioner"', 'system-ui', '-apple-system', 'sans-serif'],
        'mono': ['"Source Code Pro"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      fontSize: {
        'headline-lg': ['28px', { lineHeight: '34px', letterSpacing: '-0.4px', fontWeight: '700' }],
        'headline-md': ['20px', { lineHeight: '26px', letterSpacing: '-0.2px', fontWeight: '600' }],
        'title-md': ['15px', { lineHeight: '22px', letterSpacing: '-0.1px', fontWeight: '600' }],
        'title-sm': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '400' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '14px', letterSpacing: '0.2px', fontWeight: '600' }],
        'mono-sm': ['12px', { lineHeight: '16px', letterSpacing: '0px', fontWeight: '500' }],
        'mono-xs': ['12px', { lineHeight: '15px', letterSpacing: '0px', fontWeight: '500' }]
      },
      transitionDuration: {
        'state-change': '100ms',
        'surface-enter': '180ms'
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms'
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)'
      }
    }
  }
};
if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.tailwind.config;
}
