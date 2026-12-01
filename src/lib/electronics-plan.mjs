const lessons = [
    {
        title: "RTL design and simulation",
        topics: "Translate timing and interface requirements into synchronous Verilog or SystemVerilog. Review finite-state machines, resets, and ready/valid handshakes.",
        work: "Implement a FIFO, write a self-checking testbench, and explain the waveforms for full, empty, and backpressure cases.",
    },
    {
        title: "VLSI synthesis and verification",
        topics: "Apply timing constraints, interpret setup and hold reports, and compare area, timing, and power estimates. Use assertions and coverage to check corner cases.",
        work: "Synthesize two RTL variants, identify the critical path, and recommend a design using the synthesis reports and regression results.",
    },
    {
        title: "Analog CMOS and SPICE",
        topics: "Design a bias network and common-source amplifier. Use DC, AC, and transient sweeps to study operating point, gain, bandwidth, and clipping.",
        work: "Simulate a CMOS amplifier and compare measured gain and bandwidth with hand calculations. Explain the largest differences.",
    },
    {
        title: "Mixed-signal design and variation",
        topics: "Study ADC and DAC interfaces, sampling and quantization, and how process, supply voltage, and temperature affect circuit performance.",
        work: "Simulate a sampled front end across operating corners. Record which gain, settling, and conversion requirements pass or fail.",
    },
    {
        title: "MATLAB and Simulink",
        topics: "Model a sampled signal chain, select a digital filter, and compare floating-point and fixed-point behavior. Cross-check results against circuit or RTL simulations.",
        work: "Build a reproducible model and submit plots that show aliasing, filter response, and quantization error.",
    },
    {
        title: "Capstone and final exam",
        topics: "Integrate a sampled front end, a system model, and a verified RTL block. Review timing, robustness, and modeling assumptions across all three modules.",
        work: "Submit design files, testbenches, plots, and a trade-off report for the capstone. Take the final exam covering digital VLSI, analog and mixed-signal design, and system simulation.",
    },
];

const day = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" });

export function electronicsPrintBookingNote(date) {
    const opens = Date.parse(`${date}T00:00:00Z`);
    return Number.isFinite(opens)
        ? `Digital study materials are included. Booking for optional printed copies opens on ${dateFormat.format(opens)} (IST).`
        : "Digital study materials are included. Printed-copy booking dates will be announced.";
}

export function electronicsWeeks(startDate) {
    const start = Date.parse(`${startDate}T00:00:00Z`);
    return lessons.map((lesson, index) => {
        const first = start + day * index * 7;
        const last = first + day * 6;
        return {
            ...lesson,
            number: index + 1,
            dates: Number.isFinite(start) ? dateFormat.formatRange(first, last) : null,
        };
    });
}
