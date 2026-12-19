// Shared by the persistent bar, inline dashboard and desktop action panel.
const artwork = {
    assets: `
        <path d="M2 8Q2 5.5 5 5L16 2.5Q18 2 18 4V5H7Q3 5 3 7H19Q22 7 22 10V11H17A3.5 3.5 0 1 0 17 18H22Q22 21 19 21H5Q2 21 2 18Z"/>
        <path d="M17 12.6H23V16.4H17A1.9 1.9 0 1 1 17 12.6Z"/>`,
    work: `
        <path d="M8 6V4Q8 3 9 3H15Q16 3 16 4V6" fill="none" stroke="var(--icon-color)" stroke-width="2"/>
        <path d="M2 8.5Q2 6 5 6H19Q22 6 22 8.5V11L14 12.7V11.5H10V12.7L2 11ZM2 12.8L10 14.5V16H14V14.5L22 12.8V18Q22 21 19 21H5Q2 21 2 18Z"/>`,
    age: `
        <path d="M10.7 2.7Q12 1.4 13.3 2.7L21 11Q22.2 12.6 20 12.6H15.4V20Q15.4 21.5 14 21.5H10Q8.6 21.5 8.6 20V12.6H4Q1.8 12.6 3 11Z"/>`,
    social: `
        <circle cx="9" cy="8" r="4.3"/>
        <path d="M1 19C1 11 17 11 17 19Q17 21 15 21H3Q1 21 1 19ZM14.5 4.9C22 2.9 23 14 14.4 12Q17 9 14.5 4.9ZM16.5 13.8Q23 14 23 19Q23 21 21 21H18.4Q19.6 17 16.5 13.8Z"/>`,
    more: `
        <rect x="2.5" y="2.5" width="8" height="8" rx="2.6"/>
        <rect x="13.5" y="2.5" width="8" height="8" rx="2.6"/>
        <rect x="2.5" y="13.5" width="8" height="8" rx="2.6"/>
        <circle cx="17.5" cy="17.5" r="4.2"/>`,
    home: `
        <path d="M2 10L10 3Q12 1.3 14 3L22 10Q23 11.5 21 12H20V19Q20 21 18 21H14.4V15Q14.4 14 13.4 14H10.6Q9.6 14 9.6 15V21H6Q4 21 4 19V12H3Q1 11.5 2 10Z"/>`
};

export function navigationIcon(key) {
    if (!Object.hasOwn(artwork, key)) return '';
    const size = key === 'age' ? 30 : 26;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}"
        fill="var(--icon-color)" stroke-linecap="round" stroke-linejoin="round"
        data-nav-icon="${key}" aria-hidden="true" focusable="false" class="pointer-events-none shrink-0">${artwork[key]}</svg>`;
}
