/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import ImageCompressor from './components/ImageCompressor';

export default function App() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-neutral-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[5%] w-[40%] h-[40%] bg-emerald-50 rounded-full blur-[120px] opacity-50" />
        <div className="absolute top-[20%] -right-[10%] w-[35%] h-[35%] bg-blue-50 rounded-full blur-[120px] opacity-40" />
      </div>

      <main className="relative z-10">
        <ImageCompressor />
      </main>
    </div>
  );
}
