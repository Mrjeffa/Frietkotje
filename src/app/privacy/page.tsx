import Link from 'next/link'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">
        <Link href="/" className="text-red-600 text-sm mb-6 block">← Terug naar menukaart</Link>
        <h1 className="text-2xl font-black text-gray-900 mb-6">Privacyverklaring</h1>

        <div className="card p-6 space-y-5 text-sm text-gray-700">
          <section>
            <h2 className="font-bold text-gray-900 mb-2">Welke gegevens verzamelen wij?</h2>
            <p>Bij het plaatsen van een bestelling vragen wij: naam, telefoonnummer en optioneel e-mailadres.</p>
          </section>

          <section>
            <h2 className="font-bold text-gray-900 mb-2">Waarvoor gebruiken wij uw gegevens?</h2>
            <p>Uw gegevens worden uitsluitend gebruikt voor het verwerken en bevestigen van uw bestelling.</p>
          </section>

          <section>
            <h2 className="font-bold text-gray-900 mb-2">Bewaartermijn</h2>
            <p>
              Persoonsgegevens (naam, telefoonnummer, e-mailadres) worden <strong>automatisch na 7 dagen
              geanonimiseerd</strong>. Bestelgegevens (artikelen, bedragen, datum/tijd) blijven nog 6
              maanden bewaard voor administratie, maar zijn dan niet meer te herleiden tot een persoon.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-gray-900 mb-2">Derden</h2>
            <p>
              Betalingen verlopen via Mollie B.V. (iDEAL). Wij delen alleen de benodigde
              betaalgegevens met Mollie. Zie{' '}
              <a href="https://www.mollie.com/nl/privacy" target="_blank" rel="noopener noreferrer" className="text-red-600 underline">
                privacy policy Mollie
              </a>.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-gray-900 mb-2">Contact</h2>
            <p>Vragen over uw privacy? Neem contact op via het telefoonnummer van Frietkotje Sint Philipsland.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
