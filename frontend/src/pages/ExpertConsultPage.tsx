import React, { useEffect, useState } from 'react'
import { PhoneCall } from 'lucide-react'
import { api } from '../lib/api'
import type { District, ExpertRequestItem, Lang } from '../types'

interface Props {
  lang: Lang
  districts: District[]
  selectedDistrict: string
  expertRequests: ExpertRequestItem[]
  prefillCrop?: string
  prefillQuestion?: string
  prefillReportId?: string | null
  onRefresh: () => void
  onNotify: (type: 'success' | 'error', msg: string) => void
}

export const ExpertConsultPage: React.FC<Props> = ({
  lang,
  districts,
  selectedDistrict,
  expertRequests,
  prefillCrop = '',
  prefillQuestion = '',
  prefillReportId = null,
  onRefresh,
  onNotify,
}) => {
  const currentDist = districts.find((d) => d.id === selectedDistrict)
  const [farmerName, setFarmerName] = useState('')
  const [phone, setPhone] = useState('')
  const [cropName, setCropName] = useState(prefillCrop)
  const [urgency, setUrgency] = useState('')
  const [question, setQuestion] = useState(prefillQuestion)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (prefillCrop) setCropName(prefillCrop)
    if (prefillQuestion) setQuestion(prefillQuestion)
  }, [prefillCrop, prefillQuestion])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!farmerName.trim() || !phone.trim() || !question.trim()) return
    setSubmitting(true)
    try {
      const res = await api.submitExpert({
        report_id: prefillReportId,
        farmer_name: farmerName.trim(),
        phone: phone.trim(),
        district: currentDist?.name_te || selectedDistrict,
        crop_name: cropName.trim(),
        urgency,
        question: question.trim(),
      })
      setFarmerName('')
      setPhone('')
      setQuestion('')
      onRefresh()
      onNotify('success', lang === 'te' ? res.message_te : res.message_en)
    } catch (err: any) {
      onNotify('error', err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#1b2420]">
          {lang === 'te' ? 'వ్యవసాయ నిపుణుడి సలహా' : 'Consult an Agriculture Expert'}
        </h1>
        <p className="text-sm text-[#55645c] mt-0.5">
          {lang === 'te'
            ? 'వ్యాధి నిర్ధారణలో సందేహం ఉన్నా లేదా తీవ్రత ఎక్కువ ఉన్నా నిపుణులను సంప్రదించండి.'
            : 'Reach out when a diagnosis is uncertain or crop damage appears severe.'}
        </p>
      </div>

      <div className="rounded-2xl bg-[#eef3ef] p-5 flex items-start gap-3">
        <PhoneCall className="h-5 w-5 text-[#14532d] shrink-0 mt-0.5" />
        <div className="text-sm text-[#14532d] space-y-1">
          <div className="font-bold">
            {lang === 'te' ? 'కిసాన్ కాల్ సెంటర్: 1800-180-1551' : 'Kisan Call Centre: 1800-180-1551'}
          </div>
          <p className="text-xs text-[#1b2420]/80">
            {lang === 'te'
              ? 'ఉచిత ప్రభుత్వ సేవ (తెలుగులో). మీ సమీప రైతు సేవా కేంద్రం (RSK/RBK) వ్యవసాయ అధికారిని కూడా సంప్రదించవచ్చు.'
              : 'Free official helpline in Telugu, or visit your nearest Rythu Seva Kendra (RSK/RBK).'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="cd-card p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={farmerName}
            onChange={(e) => setFarmerName(e.target.value)}
            placeholder={lang === 'te' ? 'మీ పేరు' : 'Your name'}
            className="rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
            required
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={lang === 'te' ? 'ఫోన్ నంబర్' : 'Phone number'}
            className="rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            placeholder={lang === 'te' ? 'పంట పేరు' : 'Crop name'}
            className="rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
          />
          <select
            value={urgency}
            onChange={(e) => setUrgency(e.target.value)}
            className="rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
          >
            <option value="">{lang === 'te' ? 'అత్యవసర స్థాయి' : 'Urgency'}</option>
            <option value="normal">{lang === 'te' ? 'సాధారణ సలహా' : 'Normal'}</option>
            <option value="urgent">{lang === 'te' ? 'అత్యవసరం' : 'Urgent'}</option>
          </select>
        </div>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={4}
          placeholder={lang === 'te' ? 'మీ పంట సమస్యను వివరించండి...' : 'Describe your crop problem...'}
          className="w-full rounded-xl bg-[#f7f8f6] px-4 py-3 text-sm text-[#1b2420]"
          required
        />

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-[#14532d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#104224] disabled:opacity-50 transition"
        >
          {lang === 'te' ? 'అభ్యర్థన పంపండి' : 'Submit Request'}
        </button>
      </form>

      {expertRequests.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#1b2420]">
            {lang === 'te' ? 'గత అభ్యర్థనలు' : 'Recent Requests'}
          </h2>
          {expertRequests.map((req) => (
            <div key={req.id} className="cd-card p-4 text-sm space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1b2420]">{req.farmer_name}</span>
                <span className="text-xs text-[#55645c]">
                  {new Date(req.created_at).toLocaleDateString('te-IN')}
                </span>
              </div>
              <p className="text-xs text-[#55645c]">{req.question}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
