import React, { useState } from 'react'
import { Bell, CheckCircle2, Plus, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import type { Lang, ReminderItem } from '../types'

interface Props {
  lang: Lang
  reminders: ReminderItem[]
  onRefresh: () => void
  onNotify: (type: 'success' | 'error', msg: string) => void
}

export const RemindersPage: React.FC<Props> = ({ lang, reminders, onRefresh, onNotify }) => {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    try {
      await api.addReminder({
        title_te: title.trim(),
        title_en: title.trim(),
        due_date: dueDate,
        notes_te: notes.trim(),
      })
      setTitle('')
      setNotes('')
      onRefresh()
      onNotify('success', lang === 'te' ? 'రిమైండర్ సేవ్ చేయబడింది.' : 'Reminder saved.')
    } catch (err: any) {
      onNotify('error', err.message)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#1b2420]">
          {lang === 'te' ? 'సంరక్షణ రిమైండర్లు' : 'Crop Care Reminders'}
        </h1>
        <p className="text-sm text-[#55645c] mt-0.5">
          {lang === 'te'
            ? 'పొలం పరిశీలన మరియు తదుపరి పనుల కోసం రిమైండర్లు పెట్టుకోండి.'
            : 'Save reminders for field inspections and follow-up actions.'}
        </p>
      </div>

      <form onSubmit={handleAdd} className="cd-card p-5 space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={lang === 'te' ? 'రిమైండర్ శీర్షిక' : 'Reminder title'}
          className="w-full rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
          required
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-xl bg-[#f7f8f6] px-3.5 py-2.5 text-sm text-[#1b2420]"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={lang === 'te' ? 'గమనిక (ఐచ్ఛికం)' : 'Note (optional)'}
            className="rounded-xl bg-[#f7f8f6] px-3.5 py-2.5 text-sm text-[#1b2420]"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#104224] transition"
        >
          <Plus className="h-4 w-4" />
          {lang === 'te' ? 'రిమైండర్ జోడించండి' : 'Add Reminder'}
        </button>
      </form>

      <div className="space-y-3">
        {reminders.length === 0 ? (
          <div className="cd-card p-8 text-center text-sm text-[#55645c]">
            <Bell className="h-6 w-6 mx-auto mb-2 text-[#1d6f42] opacity-60" />
            {lang === 'te' ? 'ప్రస్తుతం రిమైండర్లు లేవు.' : 'No reminders yet.'}
          </div>
        ) : (
          reminders.map((r) => (
            <div
              key={r.id}
              className={`cd-card p-4 flex items-start justify-between gap-3 ${r.completed ? 'opacity-65' : ''}`}
            >
              <button
                type="button"
                onClick={async () => {
                  await api.toggleReminder(r.id, !r.completed)
                  onRefresh()
                }}
                className="flex items-start gap-3 text-left flex-1"
              >
                <CheckCircle2
                  className={`h-5 w-5 shrink-0 mt-0.5 ${r.completed ? 'text-[#1d6f42]' : 'text-slate-300'}`}
                />
                <div>
                  <div className={`text-sm font-semibold ${r.completed ? 'line-through text-[#55645c]' : 'text-[#1b2420]'}`}>
                    {lang === 'te' ? r.title_te : r.title_en || r.title_te}
                  </div>
                  <div className="text-xs text-[#55645c] mt-0.5">
                    {r.due_date}
                    {r.notes_te ? ` — ${r.notes_te}` : ''}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteReminder(r.id)
                  onRefresh()
                }}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                aria-label="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
