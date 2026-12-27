import { countryTitle, CountryView } from '@/components/views/country'

type Props = { params: Promise<{ slug: string }> }
export const generateMetadata = async ({ params }: Props) => ({ title: await countryTitle('gv', (await params).slug) })

export default async function Page({ params }: Props) {
  return <CountryView side="gv" slug={(await params).slug} />
}
