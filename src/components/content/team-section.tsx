"use client";

import Image from "next/image";
import { Mail } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { useContent } from "@/components/content-provider";

export function TeamSection() {
  const { team, mounted } = useContent();
  const members = [...team].sort((a, b) => a.order - b.order);

  if (!mounted || members.length === 0) return null;

  return (
    <section className="mt-12">
      <SectionHeading
        eyebrow="The people behind the counter"
        title="Meet the team"
        description="Builders, support staff and sales reps who handle your order from quotation to after-sales service."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {members.map((member) => {
          const initials = member.name
            .split(" ")
            .map((part) => part.charAt(0))
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <article key={member.id} className="overflow-hidden rounded-2xl border border-ink-100 bg-white">
              <div className="relative aspect-[4/3] bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-900">
                {member.image ? (
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    unoptimized={!member.image.startsWith("/")}
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="object-cover"
                  />
                ) : (
                  <span className="absolute inset-0 grid place-items-center font-display text-[30px] font-extrabold tracking-tight text-white/85">
                    {initials}
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="font-display text-[13.5px] font-bold text-ink-900">{member.name}</p>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-brand-600">{member.role}</p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-ink-500">{member.bio}</p>
                {member.email && (
                  <a
                    href={`mailto:${member.email}`}
                    className="mt-3 inline-flex max-w-full items-center gap-1.5 text-[11px] font-semibold text-ink-600 transition hover:text-brand-700"
                  >
                    <Mail size={12} className="shrink-0" />
                    <span className="truncate">{member.email}</span>
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
