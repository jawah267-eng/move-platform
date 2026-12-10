
import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  FileText,
  Globe2,
  IdCard,
  UserRound,
} from 'lucide-react'
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { getCar } from '../mockData'
import { fmtDate } from '../format'
import { rt as copy } from '../strings'

type RenterType = 'local' | 'foreign'

type TextFieldProps = {
  label: string
} & InputHTMLAttributes<HTMLInputElement>

function TextField({ label, className, ...props }: TextFieldProps) {
  return (
    <label className="block min-w-0 text-sm font-medium text-ink">
      {label}
      <input
        {...props}
        className={`mt-2 h-12 w-full rounded-xl border border-stone bg-ivory px-4 text-sm text-ink outline-none transition placeholder:text-olive/60 focus:border-sage focus:ring-2 focus:ring-sage/10 ${className ?? ''}`}
      />
    </label>
  )
}

type DocumentFieldProps = {
  label: string
  name: string
}

function DocumentField({ label, name }: DocumentFieldProps) {
  return (
    <label className="block min-w-0 text-sm font-medium text-ink">
      {label}
      <input
        type="file"
        name={name}
        accept="image/*,.pdf"
        required
        className="mt-2 block w-full rounded-xl border border-stone bg-ivory p-3 text-xs text-olive file:me-3 file:rounded-lg file:border-0 file:bg-sand file:px-3 file:py-2 file:text-xs file:font-medium file:text-forest"
      />
      <span className="mt-2 block text-[0.7rem] font-normal text-olive">
        {copy.renterDetails.uploadHint}
      </span>
    </label>
  )
}

export default function RenterDetailsPage() {
  const { carId } = useParams<{ carId: string }>()
  const [searchParams] = useSearchParams()

  const [renterType, setRenterType] = useState<RenterType>('local')

  const car = getCar(carId ?? '')

  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''
  const city = searchParams.get('city') || copy.home.cityValue

  const today = new Date().toISOString().slice(0, 10)

  const navigate = useNavigate()

  if (!car) {
    return (
      <div className="container-page py-10 sm:py-14">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-7 text-center paper-shadow sm:p-10">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sand text-forest">
            <CarFront aria-hidden="true" className="size-6" />
          </span>

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.insurancePage.carNotFound}
          </h1>

          <p className="mt-3 text-sm leading-7 text-olive">
            {copy.insurancePage.carNotFoundBody}
          </p>

          <ButtonLink to="/renter/search" size="lg" className="mt-6">
            {copy.insurancePage.backToSearch}
          </ButtonLink>
        </section>
      </div>
    )
  }

  const insuranceUrl =
    `/renter/insurance/${car.id}?${searchParams.toString()}`

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()

  const formData = new FormData(event.currentTarget)

  const renterData = Object.fromEntries(
    Array.from(formData.entries()).map(([key, value]) => [
      key,
      typeof value === 'string' ? value : value.name,
    ]),
  ) as Record<string, string>

  const contractUrl =
    `/renter/contract/${car.id}?${searchParams.toString()}`

  navigate(contractUrl, {
    state: {
      renter: renterData,
      renterType,
    },
  })
}

  const handleRenterTypeChange = (type: RenterType) => {
    setRenterType(type)
  }

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">

      {/* Page heading */}
      <Reveal>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="label text-olive">
              {copy.renterDetails.eyebrow}
            </p>

            <h1 className="display mt-3 text-3xl text-ink sm:text-4xl">
              {copy.renterDetails.title}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-7 text-olive">
              {copy.renterDetails.description}
            </p>
          </div>

          <Link
            to={insuranceUrl}
            className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {copy.renterDetails.backToInsurance}
          </Link>
        </div>
      </Reveal>

      {/* Booking information */}
      <Reveal delay={0.05}>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone/80 bg-linen p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
              <CarFront aria-hidden="true" className="size-5" />
            </span>

            <div className="min-w-0">
              <p className="text-xs text-olive">
                {copy.renterDetails.bookingInfo}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-ink">
                {car.name}
              </p>
              <p className="mt-1 text-xs text-olive">
                {car.office} · {city}
              </p>
            </div>
          </div>

          {from && to && (
            <div className="flex items-center gap-2 text-sm text-olive">
              <CalendarDays aria-hidden="true" className="size-4" />
              <span>
                {fmtDate(`${from}T12:00:00`)} –{' '}
                {fmtDate(`${to}T12:00:00`)}
              </span>
            </div>
          )}
        </section>
      </Reveal>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">

        {/* Renter form */}
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Personal information */}
          <Reveal delay={0.08}>
            <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                  <UserRound aria-hidden="true" className="size-5" />
                </span>

                <div>
                  <p className="label text-olive">
                    {copy.renterDetails.personalInfo}
                  </p>
                  <h2 className="display mt-1 text-2xl text-ink">
                    {copy.renterDetails.personalInfo}
                  </h2>
                </div>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <p className="mb-3 text-sm font-medium text-ink">
                    {copy.renterDetails.renterType}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={renterType === 'local'}
                      onClick={() => handleRenterTypeChange('local')}
                      className={`rounded-xl border p-4 text-start transition-all ${
                        renterType === 'local'
                          ? 'border-sage bg-sage/10 ring-1 ring-sage'
                          : 'border-stone bg-ivory hover:border-sage/50'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <IdCard aria-hidden="true" className="size-5 text-sage" />
                        {copy.renterDetails.local}
                      </span>
                      <span className="mt-2 block text-xs leading-6 text-olive">
                        {copy.renterDetails.localDescription}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={renterType === 'foreign'}
                      onClick={() => handleRenterTypeChange('foreign')}
                      className={`rounded-xl border p-4 text-start transition-all ${
                        renterType === 'foreign'
                          ? 'border-sage bg-sage/10 ring-1 ring-sage'
                          : 'border-stone bg-ivory hover:border-sage/50'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <Globe2 aria-hidden="true" className="size-5 text-sage" />
                        {copy.renterDetails.foreign}
                      </span>
                      <span className="mt-2 block text-xs leading-6 text-olive">
                        {copy.renterDetails.foreignDescription}
                      </span>
                    </button>
                  </div>
                </div>

                <TextField
                  label={copy.renterDetails.fullName}
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                />

                <TextField
                  label={copy.renterDetails.dateOfBirth}
                  name="dateOfBirth"
                  type="date"
                  max={today}
                  required
                />

                <TextField
                  label={copy.renterDetails.phone}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                />

                <TextField
                  label={copy.renterDetails.email}
                  name="email"
                  type="email"
                  autoComplete="email"
                />

                {renterType === 'foreign' && (
                  <TextField
                    label={copy.renterDetails.nationality}
                    name="nationality"
                    type="text"
                    required
                  />
                )}
              </div>
            </section>
          </Reveal>

          {/* Local renter documents */}
          {renterType === 'local' && (
            <>
              <Reveal delay={0.1}>
                <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                      <IdCard aria-hidden="true" className="size-5" />
                    </span>

                    <div>
                      <p className="label text-olive">
                        {copy.renterDetails.identitySection}
                      </p>
                      <h2 className="display mt-1 text-2xl text-ink">
                        {copy.renterDetails.identitySection}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 space-y-5">
                    <TextField
                      label={copy.renterDetails.identityNumber}
                      name="identityNumber"
                      type="text"
                      required
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <DocumentField
                        label={copy.renterDetails.identityFront}
                        name="identityFront"
                      />
                      <DocumentField
                        label={copy.renterDetails.identityBack}
                        name="identityBack"
                      />
                    </div>
                  </div>
                </section>
              </Reveal>

              <Reveal delay={0.12}>
                <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                      <FileText aria-hidden="true" className="size-5" />
                    </span>

                    <div>
                      <p className="label text-olive">
                        {copy.renterDetails.drivingSection}
                      </p>
                      <h2 className="display mt-1 text-2xl text-ink">
                        {copy.renterDetails.drivingSection}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <TextField
                      label={copy.renterDetails.licenseNumber}
                      name="licenseNumber"
                      type="text"
                      required
                    />

                    <TextField
                      label={copy.renterDetails.licenseExpiry}
                      name="licenseExpiry"
                      type="date"
                      min={today}
                      required
                    />
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <DocumentField
                      label={copy.renterDetails.licenseFront}
                      name="licenseFront"
                    />
                    <DocumentField
                      label={copy.renterDetails.licenseBack}
                      name="licenseBack"
                    />
                  </div>
                </section>
              </Reveal>
            </>
          )}

          {/* Foreign renter documents */}
          {renterType === 'foreign' && (
            <>
              <Reveal delay={0.1}>
                <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                      <Globe2 aria-hidden="true" className="size-5" />
                    </span>

                    <div>
                      <p className="label text-olive">
                        {copy.renterDetails.passportSection}
                      </p>
                      <h2 className="display mt-1 text-2xl text-ink">
                        {copy.renterDetails.passportSection}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <TextField
                      label={copy.renterDetails.passportNumber}
                      name="passportNumber"
                      type="text"
                      required
                    />

                    <TextField
                      label={copy.renterDetails.passportExpiry}
                      name="passportExpiry"
                      type="date"
                      min={today}
                      required
                    />
                  </div>

                  <div className="mt-5">
                    <DocumentField
                      label={copy.renterDetails.passportFile}
                      name="passportFile"
                    />
                  </div>
                </section>
              </Reveal>

              <Reveal delay={0.12}>
                <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                      <IdCard aria-hidden="true" className="size-5" />
                    </span>

                    <div>
                      <p className="label text-olive">
                        {copy.renterDetails.residenceSection}
                      </p>
                      <h2 className="display mt-1 text-2xl text-ink">
                        {copy.renterDetails.residenceSection}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <TextField
                      label={copy.renterDetails.residenceNumber}
                      name="residenceNumber"
                      type="text"
                      required
                    />

                    <TextField
                      label={copy.renterDetails.residenceExpiry}
                      name="residenceExpiry"
                      type="date"
                      min={today}
                      required
                    />
                  </div>

                  <div className="mt-5">
                    <DocumentField
                      label={copy.renterDetails.residenceFile}
                      name="residenceFile"
                    />
                  </div>
                </section>
              </Reveal>

              <Reveal delay={0.14}>
                <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                      <FileText aria-hidden="true" className="size-5" />
                    </span>

                    <div>
                      <p className="label text-olive">
                        {copy.renterDetails.internationalLicenseSection}
                      </p>
                      <h2 className="display mt-1 text-2xl text-ink">
                        {copy.renterDetails.internationalLicenseSection}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <TextField
                      label={copy.renterDetails.internationalLicenseNumber}
                      name="internationalLicenseNumber"
                      type="text"
                      required
                    />

                    <TextField
                      label={copy.renterDetails.internationalLicenseExpiry}
                      name="internationalLicenseExpiry"
                      type="date"
                      min={today}
                      required
                    />
                  </div>

                  <div className="mt-5">
                    <DocumentField
                      label={copy.renterDetails.internationalLicenseFile}
                      name="internationalLicenseFile"
                    />
                  </div>
                </section>
              </Reveal>
            </>
          )}

          {/* Demo notice */}
          <Reveal delay={0.16}>
            <section className="flex items-start gap-3 rounded-xl border border-copper/20 bg-copper/5 p-4">
              <FileText
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-copper"
              />
              <p className="text-xs leading-6 text-ink/75">
                {copy.renterDetails.demoNotice}
              </p>
            </section>
          </Reveal>

          <Button type="submit" size="lg" className="w-full justify-center">
            {copy.renterDetails.submit}
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Button>
        </form>

        {/* Side information */}
        <Reveal delay={0.1} className="xl:sticky xl:top-6">
          <aside className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-6">
            <p className="label text-olive">MOVE</p>

            <h2 className="display mt-2 text-3xl text-ink">
              {copy.renterDetails.renterType}
            </h2>

            <div className="mt-5 rounded-xl bg-sand/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-forest">
                {renterType === 'local' ? (
                  <IdCard aria-hidden="true" className="size-5" />
                ) : (
                  <Globe2 aria-hidden="true" className="size-5" />
                )}
                {renterType === 'local'
                  ? copy.renterDetails.local
                  : copy.renterDetails.foreign}
              </div>

              <p className="mt-2 text-xs leading-6 text-olive">
                {renterType === 'local'
                  ? copy.renterDetails.localDescription
                  : copy.renterDetails.foreignDescription}
              </p>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <UserRound className="mt-0.5 size-4 shrink-0 text-sage" />
                <p className="text-sm leading-6 text-olive">
                  {copy.renterDetails.personalInfo}
                </p>
              </div>

              {renterType === 'local' ? (
                <>
                  <div className="flex items-start gap-3">
                    <IdCard className="mt-0.5 size-4 shrink-0 text-sage" />
                    <p className="text-sm leading-6 text-olive">
                      {copy.renterDetails.identitySection}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 size-4 shrink-0 text-sage" />
                    <p className="text-sm leading-6 text-olive">
                      {copy.renterDetails.drivingSection}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <Globe2 className="mt-0.5 size-4 shrink-0 text-sage" />
                    <p className="text-sm leading-6 text-olive">
                      {copy.renterDetails.passportSection}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <IdCard className="mt-0.5 size-4 shrink-0 text-sage" />
                    <p className="text-sm leading-6 text-olive">
                      {copy.renterDetails.residenceSection}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 size-4 shrink-0 text-sage" />
                    <p className="text-sm leading-6 text-olive">
                      {copy.renterDetails.internationalLicenseSection}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 border-t border-stone/70 pt-5">
              <ButtonLink
                to={insuranceUrl}
                variant="outline"
                size="lg"
                className="w-full justify-center"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                {copy.renterDetails.backToInsurance}
              </ButtonLink>
            </div>
          </aside>
        </Reveal>
      </div>
    </div>
  )
}
