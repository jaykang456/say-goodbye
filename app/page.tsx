"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { ChatContainer } from "@/components/ChatContainer";

export default function Home() {
  const [started, setStarted] = useState(false);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-md flex flex-col items-center">
        <AnimatePresence mode="wait">
          {!started ? (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-8 flex flex-col items-center"
            >
              {/* Premium Uppercase Logo on Intro Screen */}
              <div className="flex items-center justify-center py-8 mb-2">
                <h1 className="text-xl md:text-2xl font-light tracking-[0.6em] text-slate-900 dark:text-slate-100 uppercase ml-[0.6em]">
                  SAY GOODBYE
                </h1>
              </div>

              <div className="space-y-2">
                <p className="text-slate-800 dark:text-slate-100 text-xl font-light tracking-tight">
                  상처 없는 이별을 위한 메시지 만들기
                </p>
                <p className="text-slate-400 dark:text-slate-500 text-sm font-light tracking-wide">
                  당신의 상황에 꼭 맞는 마지막 인사를 대신 써 드립니다.
                </p>
              </div>

              <div className="pt-8 w-full">
                <Button
                  size="lg"
                  className="w-full rounded-full text-lg h-12 bg-slate-800 hover:bg-slate-700 text-white shadow-lg transition-all"
                  onClick={() => setStarted(true)}
                >
                  상담 시작하기
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full h-[85vh] flex flex-col items-center"
            >
              {/* Persistent Premium Logo above the chat window */}
              <div className="flex flex-col items-center mb-6">
                <h1 className="text-sm font-light tracking-[0.5em] text-slate-900 dark:text-slate-100 uppercase ml-[0.5em]">
                  SAY GOODBYE
                </h1>
              </div>

              <div className="w-full flex-1 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-4 overflow-hidden">
                <ChatContainer />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
