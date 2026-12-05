export const pageSize = 10;

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const priceFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 20,
});

export const formatDate = (date: string) => dateFormatter.format(new Date(date));
export const formatPrice = (price: number) => priceFormatter.format(price);
