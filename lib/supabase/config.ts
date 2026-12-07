/** Só a origem (https://xxxx.supabase.co): ignora "/rest/v1/", barras finais e espaços colados por engano. */
export function urlSupabase() {
  const bruto = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  try {
    return new URL(bruto).origin;
  } catch {
    return bruto;
  }
}

export function chaveAnonSupabase() {
  return (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
}
