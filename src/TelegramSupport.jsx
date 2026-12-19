const handle = 'justmeandmyself_6';

export default function TelegramSupport({ floating = false }) {
  return (
    <a
      href={`https://t.me/${handle}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Telegram support @${handle}`}
      title={`Telegram support @${handle}`}
      className={floating
        ? 'fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 rounded-full shadow-lg ring-2 ring-white transition-transform hover:scale-105 sm:right-6'
        : 'inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-500'}
    >
      <img src="/images/telegram-support.svg" alt="" className={floating ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-7 h-7'} />
      {!floating && `Telegram @${handle}`}
    </a>
  );
}
