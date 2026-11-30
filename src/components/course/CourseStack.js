"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./course.module.css";

export default function CourseStack({ panels }) {
    const stack = useRef(null);
    const frame = useRef(null);
    const navigation = useRef(null);
    const slides = useRef([]);
    const steps = useRef([]);
    const activeRef = useRef(-1);
    const heightRef = useRef([]);
    const [active, setActive] = useState(-1);

    useEffect(() => {
        const root = stack.current;
        const viewport = frame.current;
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        let raf = 0;

        function update() {
            raf = 0;
            if (!root.hasAttribute("data-stacked")) return;
            const top = Number.parseFloat(getComputedStyle(viewport.parentElement).top);
            const index = steps.current.findLastIndex((step) => step && step.getBoundingClientRect().top <= top + 1);
            const next = Math.max(0, index);
            const offset = Math.max(0, top - steps.current[next].getBoundingClientRect().top);
            const overflow = heightRef.current[next] || 0;
            viewport.style.setProperty("--panel-offset", `${-Math.min(offset, overflow)}px`);
            if (next !== activeRef.current) {
                activeRef.current = next;
                setActive(next);
                const menu = navigation.current;
                const link = menu.children[next];
                const linkBounds = link.getBoundingClientRect();
                const menuBounds = menu.getBoundingClientRect();
                if (linkBounds.left < menuBounds.left || linkBounds.right > menuBounds.right) {
                    menu.scrollLeft += linkBounds.left - menuBounds.left - (menu.clientWidth - link.clientWidth) / 2;
                }
            }
        }

        function queueUpdate() {
            if (!raf) raf = requestAnimationFrame(update);
        }

        function measure() {
            if (preference.matches || window.innerHeight < 540) {
                root.removeAttribute("data-stacked");
                activeRef.current = -1;
                setActive(-1);
                return;
            }

            const wasStacked = root.hasAttribute("data-stacked");
            root.setAttribute("data-stacked", "");
            const height = viewport.clientHeight;
            if (!height) return;
            heightRef.current = slides.current.map((slide, index) => {
                const overflow = Math.max(0, slide.offsetHeight - height + 1);
                steps.current[index].style.height = `${overflow + Math.min(450, Math.max(245, height * .65))}px`;
                return overflow;
            });

            if (!wasStacked && window.location.hash) {
                const step = steps.current.find((item) => item && `#${item.id}` === window.location.hash);
                if (step) scrollToStep(step, viewport.parentElement);
            }
            update();
        }

        const resize = new ResizeObserver(measure);
        slides.current.forEach((slide) => resize.observe(slide));
        resize.observe(viewport);
        measure();
        window.addEventListener("scroll", queueUpdate, { passive: true });
        window.addEventListener("resize", measure);
        preference.addEventListener("change", measure);

        return () => {
            resize.disconnect();
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", queueUpdate);
            window.removeEventListener("resize", measure);
            preference.removeEventListener("change", measure);
        };
    }, []);

    function goTo(event, index) {
        if (!stack.current.hasAttribute("data-stacked") || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.replaceState(null, "", `#${panels[index].id}`);
        scrollToStep(steps.current[index], frame.current.parentElement);
        activeRef.current = index;
        frame.current.style.setProperty("--panel-offset", "0px");
        setActive(index);
    }

    function revealFocus(event) {
        if (!stack.current.hasAttribute("data-stacked")) return;
        const viewport = frame.current.getBoundingClientRect();
        const focused = event.target.getBoundingClientRect();
        const shift = focused.top < viewport.top
            ? focused.top - viewport.top - 8
            : Math.max(0, focused.bottom - viewport.bottom + 8);
        if (shift) window.scrollBy({ top: shift, behavior: "instant" });
    }

    return (
        <div className={styles.courseStack} ref={stack}>
            <div className={styles.stackStage}>
                <nav ref={navigation} className={styles.stackNav} aria-label="Course sections">
                    {panels.map(({ id, label }, index) => (
                        <a key={id} href={`#${id}`} aria-current={active === index ? "location" : undefined} onClick={(event) => goTo(event, index)}>{label}</a>
                    ))}
                </nav>
                <div className={styles.stackFrame} ref={frame} onFocus={revealFocus}>
                    {panels.map(({ id, content }, index) => (
                        <div key={id} data-active={active === index || undefined} className={styles.stackSlide}
                            id={active < 0 ? id : undefined} inert={active >= 0 && active !== index ? true : undefined}
                            ref={(node) => { slides.current[index] = node; }}>
                            {content}
                        </div>
                    ))}
                </div>
            </div>
            <div className={styles.stackSteps} aria-hidden="true">
                {panels.map(({ id }, index) => (
                    <div key={id} id={active >= 0 ? id : undefined} ref={(node) => { steps.current[index] = node; }} />
                ))}
            </div>
        </div>
    );
}


function scrollToStep(step, stage) {
    const top = Number.parseFloat(getComputedStyle(stage).top);
    window.scrollTo({ top: window.scrollY + step.getBoundingClientRect().top - top + 1, behavior: "instant" });
}
