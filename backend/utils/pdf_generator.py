"""
PDF Report Generator: Creates a downloadable PDF report for a completed interview session.
Uses ReportLab for PDF generation with fallback to a plain text report.
"""
import io
from datetime import datetime


def generate_interview_report(interview_data: dict) -> bytes:
    """
    Generate a PDF report for an interview session.
    Returns the PDF as bytes.
    """
    try:
        return _generate_reportlab_pdf(interview_data)
    except ImportError:
        return _generate_text_fallback(interview_data).encode("utf-8")
    except Exception as e:
        return f"Error generating report: {str(e)}".encode("utf-8")


def _generate_reportlab_pdf(interview_data: dict) -> bytes:
    """Generate a proper PDF using ReportLab."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.enums import TA_CENTER, TA_LEFT

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=20*mm,
        rightMargin=20*mm,
        topMargin=20*mm,
        bottomMargin=20*mm,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "Title", parent=styles["Title"],
        fontSize=22, textColor=colors.HexColor("#6366f1"),
        spaceAfter=6, alignment=TA_CENTER
    )
    subtitle_style = ParagraphStyle(
        "Subtitle", parent=styles["Normal"],
        fontSize=11, textColor=colors.HexColor("#9ca3af"),
        spaceAfter=4, alignment=TA_CENTER
    )
    heading_style = ParagraphStyle(
        "Heading", parent=styles["Heading2"],
        fontSize=13, textColor=colors.HexColor("#4f46e5"),
        spaceBefore=12, spaceAfter=6
    )
    body_style = ParagraphStyle(
        "Body", parent=styles["Normal"],
        fontSize=10, textColor=colors.HexColor("#374151"),
        spaceAfter=4, leading=14
    )
    label_style = ParagraphStyle(
        "Label", parent=styles["Normal"],
        fontSize=9, textColor=colors.HexColor("#6b7280"),
        spaceAfter=2
    )

    story = []

    # Header
    story.append(Paragraph("🎯 InterviewBot AI", title_style))
    story.append(Paragraph("Interview Performance Report", subtitle_style))
    story.append(Spacer(1, 6*mm))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e5e7eb")))
    story.append(Spacer(1, 4*mm))

    # Summary section
    score = interview_data.get("percentage_score", 0)
    score_color = "#10b981" if score >= 70 else "#f59e0b" if score >= 50 else "#f43f5e"

    summary_data = [
        ["Field", "Value"],
        ["Role", interview_data.get("job_role", "N/A")],
        ["Topic", interview_data.get("topic", "All")],
        ["Difficulty", interview_data.get("difficulty", "medium").title()],
        ["Mode", interview_data.get("mode", "text").title()],
        ["Overall Score", f"{score}%"],
        ["Questions Answered", str(len(interview_data.get("answers", [])))],
        ["Date", interview_data.get("started_at", datetime.now().isoformat())[:10]],
    ]

    table = Table(summary_data, colWidths=[60*mm, 110*mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 10),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f9fafb")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#f9fafb"), colors.HexColor("#ffffff")]),
        ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 1), (-1, -1), 10),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("TEXTCOLOR", (1, 5), (1, 5), colors.HexColor(score_color)),
        ("FONTNAME", (1, 5), (1, 5), "Helvetica-Bold"),
    ]))
    story.append(table)
    story.append(Spacer(1, 6*mm))

    # Answer breakdown
    answers = interview_data.get("answers", [])
    if answers:
        story.append(Paragraph("Answer Breakdown", heading_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e5e7eb")))

        for i, answer in enumerate(answers, 1):
            story.append(Spacer(1, 4*mm))
            story.append(Paragraph(f"Q{i}: {answer.get('question_text', 'N/A')}", heading_style))

            # Scores table
            score_val = answer.get("score", 0)
            scores_data = [
                ["Overall", "Relevance", "Correctness", "Clarity"],
                [
                    f"{score_val}/10",
                    f"{answer.get('relevance', 0)}/10",
                    f"{answer.get('correctness', 0)}/10",
                    f"{answer.get('clarity', 0)}/10",
                ],
            ]
            scores_table = Table(scores_data, colWidths=[42*mm, 42*mm, 42*mm, 42*mm])
            scores_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f3f4f6")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]))
            story.append(scores_table)
            story.append(Spacer(1, 2*mm))

            # Answer text
            story.append(Paragraph("Your Answer:", label_style))
            user_answer = answer.get("user_answer", "(No answer provided)")
            story.append(Paragraph(user_answer[:500] + ("..." if len(user_answer) > 500 else ""), body_style))

            # Feedback
            if answer.get("feedback"):
                story.append(Paragraph("Feedback:", label_style))
                story.append(Paragraph(answer["feedback"], body_style))

            # Suggested answer
            if answer.get("suggested_answer"):
                story.append(Paragraph("Model Answer:", label_style))
                story.append(Paragraph(answer["suggested_answer"], body_style))

    # Footer
    story.append(Spacer(1, 8*mm))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e5e7eb")))
    story.append(Spacer(1, 3*mm))
    story.append(Paragraph(
        f"Generated by InterviewBot AI · {datetime.now().strftime('%B %d, %Y at %I:%M %p')}",
        ParagraphStyle("Footer", parent=styles["Normal"], fontSize=8,
                       textColor=colors.HexColor("#9ca3af"), alignment=TA_CENTER)
    ))

    doc.build(story)
    return buffer.getvalue()


def _generate_text_fallback(interview_data: dict) -> str:
    """Plain text report when ReportLab is unavailable."""
    lines = [
        "=== InterviewBot AI — Interview Report ===\n",
        f"Role: {interview_data.get('job_role', 'N/A')}",
        f"Topic: {interview_data.get('topic', 'All')}",
        f"Difficulty: {interview_data.get('difficulty', 'medium')}",
        f"Overall Score: {interview_data.get('percentage_score', 0)}%\n",
        "--- Answer Breakdown ---",
    ]
    for i, answer in enumerate(interview_data.get("answers", []), 1):
        lines.append(f"\nQ{i}: {answer.get('question_text', '')}")
        lines.append(f"Score: {answer.get('score', 0)}/10")
        lines.append(f"Your answer: {answer.get('user_answer', '(none)')}")
        if answer.get("feedback"):
            lines.append(f"Feedback: {answer['feedback']}")
    lines.append("\n=== End of Report ===")
    return "\n".join(lines)
