import { redirect } from 'next/navigation';

/* Ancienne page copiée de docs.boat.dev (commandes `boat`, absentes de
   Devsky). Le guide adapté vit désormais dans la documentation. */
export default function AgentCodeRedirect() {
  redirect('/fr/docs/guides/agents');
}
