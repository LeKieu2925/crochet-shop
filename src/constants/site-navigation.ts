// Khai báo menu một lần để Header và Footer luôn dùng cùng đường dẫn.
export const siteNavigation = [
  { label: "Trang chủ", href: "/" },
  { label: "Sản phẩm", href: "/products" },
  { label: "Học móc len", href: "/tutorials" },
  { label: "Thư viện Chart", href: "/charts" },
  { label: "Chartbox AI", href: "/chatbot" },
] as const;
