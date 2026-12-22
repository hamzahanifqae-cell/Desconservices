'use client';
/* Messages: the top-bar menu (one line per job) and the chat on a job's page. */
import { Fragment, useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { markChatRead, sendMessage } from '@/actions/portal';
import { ROLE_LABEL, fmtDT, fmtDay, fmtTime, type Role } from '@/lib/format';
import type { ChatRow } from '@/lib/queries';
import { AutoRefresh, useDropdown, useToast } from './interactive';
import { Avatar } from './ui';

/** One tick: sent. Two blue ticks: read. */
const Ticks = ({ read }: { read: boolean }) => <i className={`bi ticks ${read ? 'bi-check2-all read' : 'bi-check2'}`} role="img" aria-label={read ? 'Read' : 'Sent'} />;

const JOB_PAGE: Record<Role, string> = { admin: '/admin/requests', client: '/client/requests', employee: '/employee/jobs' };

export function MessagesMenu({ role, chats }: { role: Role; chats: ChatRow[] }) {
  const { open, setOpen, ref, sheet, grip } = useDropdown();
  const unread = chats.reduce((n, c) => n + c.unread, 0);
  return (
    <div className="ff-dropdown" ref={ref}>
      <button type="button" className="icon-btn" title="Messages" aria-label={unread ? `Messages, ${unread} unread` : 'Messages'} aria-expanded={open} onClick={() => setOpen(!open)}>
        <i className="bi bi-chat-dots" />{unread > 0 && <span className="dot">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && <div className="sheet-back" onClick={() => setOpen(false)} />}
      {open && (
        <div className="dropdown-menu notif-menu" ref={sheet}>
          <div className="notif-head chats-head" {...grip}><div className="sheet-grab" aria-hidden="true" /><h6 className="m-0 text-white">Messages</h6>{unread > 0 && <span className="badge bg-light text-dark">{unread} unread</span>}</div>
          <div className="notif-list">
            {chats.length ? chats.map(c => (
              <Link key={c.requestId} href={`${JOB_PAGE[role]}/${c.requestId}#messages`} className={`dropdown-item chat-row ${c.unread ? 'unread' : ''}`} onClick={() => setOpen(false)}>
                <span className="chat-row-top"><b>{c.code} · {c.title}</b><time>{fmtDay(c.at) === 'Today' ? fmtTime(c.at) : fmtDay(c.at)}</time></span>
                {role !== 'client' && <span className="chat-row-client">{c.client}</span>}
                <span className="chat-row-last">
                  <span>{c.mine ? <><Ticks read={c.seen} /> You: </> : `${c.from}: `}{c.text}</span>
                  {c.unread > 0 && <span className="chat-count" aria-label={`${c.unread} unread`}>{c.unread}</span>}
                </span>
              </Link>
            )) : <div className="p-4 text-center text-muted small"><i className="bi bi-chat-dots d-block fs-3 mb-2" />No messages yet. Open a job to start a chat.</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export type ChatMessage = { id: number; name: string; role: string; photo: string | null; text: string; at: Date; mine: boolean; unread: boolean; reads: { name: string; at: Date }[] };

export function Chat({ role, requestId, messages, closed }: { role: Role; requestId: number; messages: ChatMessage[]; closed: boolean }) {
  const box = useRef<HTMLDivElement>(null), form = useRef<HTMLFormElement>(null);
  const [visible, setVisible] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const last = messages.at(-1);
  const unread = messages.some(m => m.unread);

  // a message counts as read only while the chat itself is on the screen of an open tab
  useEffect(() => {
    let onScreen = false;
    const update = () => setVisible(onScreen && document.visibilityState === 'visible');
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; update(); }, { threshold: 0.3 });
    seen.observe(box.current!);
    document.addEventListener('visibilitychange', update);
    return () => { seen.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  useEffect(() => { if (visible && unread && last) markChatRead(role, requestId, last.id).catch(() => {}); }, [visible, unread, last?.id, role, requestId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { box.current!.scrollTop = box.current!.scrollHeight; }, [last?.id]); // newest message in view
  useEffect(() => { if (location.hash === '#messages') box.current!.closest('#messages')?.scrollIntoView(); }, []); // also when the link opens in a new tab

  return (
    <>
      <div className="chat" ref={box} tabIndex={0} role="log" aria-label="Messages">
        {messages.length ? messages.map((m, i) => {
          const prev = messages[i - 1], day = fmtDay(m.at), newDay = !prev || fmtDay(prev.at) !== day;
          const first = newDay || prev.mine !== m.mine || prev.name !== m.name || prev.role !== m.role; // first of a run by the same person
          const readBy = m.reads.map(r => `${r.name}, ${fmtDT(r.at)}`).join(' · ');
          return (
            <Fragment key={m.id}>
              {newDay && <div className="chat-day"><span suppressHydrationWarning>{day}</span></div>}
              <div className={`chat-line ${m.mine ? 'mine' : ''} ${first ? 'first' : ''}`}>
                {!m.mine && <span className="chat-face">{first && <Avatar name={m.name} photo={m.photo} size="sm" />}</span>}
                <div className={`msg ${m.mine ? 'me' : ''}`}>
                  {!m.mine && first && <div className="who">{m.name} · {ROLE_LABEL[m.role]}</div>}
                  <span className="msg-text">{m.text}</span>
                  <span className="msg-time" title={m.mine ? `Sent ${fmtDT(m.at)}${readBy ? ` · Read by ${readBy}` : ''}` : `Received ${fmtDT(m.at)}`}>{fmtTime(m.at)}{m.mine && <Ticks read={m.reads.length > 0} />}</span>
                </div>
              </div>
              {m === last && m.mine && readBy && <div className="chat-read">Read by {readBy}</div>}
            </Fragment>
          );
        }) : <div className="chat-empty"><i className="bi bi-chat-dots" />No messages yet.</div>}
      </div>
      {closed ? <div className="small text-muted mt-3"><i className="bi bi-lock" /> This job is finished, so the chat is closed.</div> : (
        <form ref={form} className="d-flex gap-2 mt-3" onSubmit={e => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          start(async () => {
            const r = await sendMessage(role, fd).catch(() => ({ error: 'The message was not sent. Check your connection and try again.' }));
            if (r.error) toast(r.error, true); else form.current?.reset(); // keep the text if sending failed
          });
        }}>
          <input type="hidden" name="id" value={requestId} />
          <input className="form-control" name="text" placeholder="Write a message…" aria-label="Write a message" maxLength={2000} required autoComplete="off" readOnly={pending} />
          <button className="btn btn-primary" disabled={pending} aria-label="Send">{pending ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-send" />}</button>
        </form>
      )}
      {visible && !closed && <AutoRefresh seconds={4} />}
    </>
  );
}
