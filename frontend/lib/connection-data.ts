export interface ConnectionAccount {
  name: string;
  handle: string;
  category: string;
}

export const FOLLOWERS: ConnectionAccount[] = [
  { name: "Rania Putri", handle: "raniadekor", category: "Dekorasi acara" },
  { name: "Nadia Putri", handle: "nadiaputri", category: "Penyelenggara acara" },
  { name: "Kreasi Kita", handle: "kreasikita", category: "Event organizer" },
];

export const NEW_FOLLOWERS: ConnectionAccount[] = [
  { name: "Dina Maharani", handle: "dinamaharani", category: "Fotografi acara" },
  { name: "Bima Pratama", handle: "bimapratama", category: "Musik & hiburan" },
];

export const FOLLOWING: ConnectionAccount[] = [
  { name: "Alya Wedding", handle: "alyawedding", category: "Wedding organizer" },
  { name: "Mawar Decor", handle: "mawardecor", category: "Dekorasi acara" },
  { name: "Dapur Rasa", handle: "dapurrasa", category: "Katering" },
];
