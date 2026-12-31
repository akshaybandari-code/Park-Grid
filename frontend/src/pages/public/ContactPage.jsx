import React, { useState } from 'react';
import { toast } from 'sonner';
import { Mail, MapPin, Phone } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || message.trim().length < 10) {
      toast.error('Please enter your name, a valid email, and a detailed message.');
      return;
    }
    setSubmitted(true);
    toast.success('Inquiry received. Our facility operations team will respond shortly.');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Facility Support
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Contact Operations
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Questions about fleet accounts, gate hardware integration, or parking facility
                onboarding? Reach our team directly.
              </p>
            </div>

            <div className="space-y-4 border-t border-slate-200 pt-6 text-sm dark:border-slate-800">
              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <Mail className="h-4 w-4 text-blue-600" />
                <span>operations@parkgrid.example</span>
              </div>
              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <Phone className="h-4 w-4 text-blue-600" />
                <span className="font-mono">+91 80 4120 9800</span>
              </div>
              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span>Central Mobility Hub, Tower B</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              {submitted ? (
                <div className="space-y-3 py-8 text-center">
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                    Message Sent
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Thank you, {name}. Our facility desk has logged your inquiry for {email}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="mt-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Your name"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="you@company.com"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Inquiry Details
                    </label>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                      placeholder="Tell us about your parking facility or support question..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    Submit Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
