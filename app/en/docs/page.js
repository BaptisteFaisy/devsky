import { redirect } from 'next/navigation';

/* The English Machines section has no separate home page: /en/docs lands
   on its first page, Sizes. */
export default function EnDocsHome() {
  redirect('/en/docs/machines');
}
