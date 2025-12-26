import { useEffect, useCallback, useRef } from 'react';

const BREAK_REMINDER_MS = 90 * 60 * 1000; // 90 minutes
// const BREAK_REMINDER_MS = 10 * 1000; // 10 seconds for testing

export const useProductivityAlerts = (isWorking: boolean, isOnBreak: boolean) => {
    const lastAlertTimeRef = useRef<number>(Date.now());

    const requestPermission = useCallback(async () => {
        if (!("Notification" in window)) return;
        if (Notification.permission === 'default') {
            await Notification.requestPermission();
        }
    }, []);

    useEffect(() => {
        // Reset timer when break starts or work stops
        if (!isWorking || isOnBreak) {
            lastAlertTimeRef.current = Date.now();
            return;
        }

        const checkInterval = setInterval(() => {
            const now = Date.now();
            const elapsed = now - lastAlertTimeRef.current;

            if (elapsed >= BREAK_REMINDER_MS) {
                if (Notification.permission === 'granted') {
                    new Notification("JobLogger: Break Reminder", {
                        body: "You've been crushing it for 90 minutes! Time to stand up and stretch.",
                        icon: "/favicon.svg"
                    });
                }
                lastAlertTimeRef.current = now; // Reset until next window
            }
        }, 60000); // Check every minute

        return () => clearInterval(checkInterval);
    }, [isWorking, isOnBreak]);

    return { requestPermission };
};
