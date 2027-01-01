import { useState, type ReactNode } from 'react';
import { Apple, Download, MonitorSmartphone, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { install, useInstalled } from '../lib/install';

const LATEST = 'https://github.com/saucynandhu/cineflex/releases/latest/download';
const BUTTON = 'inline-flex items-center gap-2 rounded bg-white px-5 py-2.5 font-bold text-black transition-colors hover:bg-white/75';

function Card({ icon, title, needs, action, children }: { icon: ReactNode; title: string; needs: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-md bg-[#232323] p-6">
      <div className="flex items-center gap-3">{icon}<h2 className="text-2xl font-bold">{title}</h2></div>
      <p className="mb-5 mt-1 text-sm text-[#a3a3a3]">{needs}</p>
      <div>{action}</div>
      <div className="mt-6 text-sm leading-relaxed text-[#d2d2d2]">{children}</div>
    </section>
  );
}

const Steps = ({ children }: { children: ReactNode }) => <ol className="list-decimal space-y-2 pl-5">{children}</ol>;

export default function Apps() {
  const installed = useInstalled();
  const [help, setHelp] = useState<string | null>(null);

  useDocumentTitle('Get the app');

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-28 md:px-12">
      <h1 className="text-4xl font-black tracking-tight md:text-5xl">Get the app</h1>
      <p className="mt-4 max-w-2xl text-lg text-[#b3b3b3]">
        The Mac and Android apps block the players' ads and pop-ups, and keep themselves up to date.
      </p>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <Card
          icon={<Apple size={26} aria-hidden />}
          title="Mac"
          needs="macOS 13.3 or later"
          action={<a href={`${LATEST}/Cineflex-mac.zip`} className={BUTTON}><Download size={18} aria-hidden /> Download for Mac</a>}
        >
          <Steps>
            <li>Open the download, then move Cineflex to your Applications folder.</li>
            <li>Open it. Your Mac will say it can't check the app; choose Done.</li>
            <li>Go to System Settings, Privacy &amp; Security, and choose Open Anyway. You only do this once.</li>
          </Steps>
        </Card>

        <Card
          icon={<Smartphone size={26} aria-hidden />}
          title="Android"
          needs="Android 8 or later"
          action={<a href={`${LATEST}/Cineflex.apk`} className={BUTTON}><Download size={18} aria-hidden /> Download APK</a>}
        >
          <Steps>
            <li>Open the downloaded file.</li>
            <li>If Android asks, allow your browser to install apps.</li>
            <li>Tap Install. The first update asks for the same permission; on Android 12 and later, the ones after that install on their own.</li>
          </Steps>
        </Card>

        <Card
          icon={<MonitorSmartphone size={26} aria-hidden />}
          title="iPhone, Windows and others"
          needs="Installs from your browser"
          action={installed
            ? <p className="py-2.5 font-bold">Already installed</p>
            : <button type="button" className={BUTTON} onClick={async () => setHelp(await install())}><Download size={18} aria-hidden /> Install</button>}
        >
          {help && <p role="status" className="mb-3 font-bold text-white">{help}.</p>}
          <p>
            Opens like an app, but it can't block the players' ads. For that, see <Link to="/ads" className="underline">About ads</Link>.
          </p>
        </Card>
      </div>

      <div className="mt-10 max-w-3xl space-y-3 text-sm leading-relaxed text-[#a3a3a3]">
        <p>
          <span className="font-bold text-white">Bring your list with you.</span> Each app starts with an empty list.
          Choose Back up in <Link to="/my-list" className="underline">My List</Link>, then Restore in the app.
        </p>
        <p><span className="font-bold text-white">Still seeing an ad?</span> Ads that are part of the video itself can't be blocked. Try another source.</p>
      </div>
    </div>
  );
}
