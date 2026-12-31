"use client";

import { Activity } from "lucide-react";

export function Header() {
    return (
        <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-3 sm:px-6">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
                    <Activity className="h-4 w-4" />
                </div>
                <h1 className="text-base font-bold tracking-tight text-slate-900">Animal Counter</h1>
            </div>
        </header>
    );
}
