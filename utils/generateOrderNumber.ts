export function generateOrderNumber(deliveryType: 'morning' | 'evening', userName?: string) {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const unique = String(now.getTime()).slice(-4);
  const type = deliveryType === 'evening' ? 'E' : 'M';
  const initials = userName ? userName.slice(0, 2).toUpperCase() : '';
  return `ORD-${yy}${mm}${dd}-${unique}-${type}${initials ? '-' + initials : ''}`;
}
