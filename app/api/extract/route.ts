import { NextResponse } from 'next/server'

type Confidence = 'High' | 'Medium' | 'Low'

type ExtractedField = {
  value: string
  confidence: Confidence
}

type ExtractedData = {
  studentName: ExtractedField
  degreeTitle: ExtractedField
  institution: ExtractedField
  fieldOfStudy: ExtractedField
  grade: ExtractedField
  dateOfAward: ExtractedField
}

const emptyField: ExtractedField = { value: '', confidence: 'Low' }

function field(value: string, confidence: Confidence): ExtractedField {
  return { value: value.trim(), confidence }
}

function matchValue(text: string, patterns: RegExp[]): ExtractedField {
  for (const pattern of patterns) {
    const match = text.match(pattern)
    const value = match?.[1]?.replace(/\s+/g, ' ').trim()

    if (value) {
      return field(value, 'Medium')
    }
  }

  return emptyField
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchTableValue(documentText: string, labels: string[]): ExtractedField {
  const lines = documentText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  for (const label of labels) {
    const escapedLabel = escapeRegExp(label)

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index]
      const inlineMatch = line.match(new RegExp(`^${escapedLabel}\\s*[:|\\-]?\\s+(.+)$`, 'i'))

      if (inlineMatch?.[1] && inlineMatch[1].toLowerCase() !== 'value') {
        return field(inlineMatch[1], 'High')
      }

      if (line.toLowerCase() === label.toLowerCase()) {
        const nextLine = lines[index + 1]

        if (nextLine && nextLine.toLowerCase() !== 'value') {
          return field(nextLine, 'High')
        }
      }
    }
  }

  return emptyField
}

function matchFlattenedTableValue(text: string, label: string, nextLabels: string[]): ExtractedField {
  const escapedLabel = escapeRegExp(label)
  const escapedNextLabels = nextLabels.map(escapeRegExp).join('|')
  const pattern = new RegExp(`${escapedLabel}\\s+(.+?)(?=\\s+(?:${escapedNextLabels})\\s+|$)`, 'i')
  const match = text.match(pattern)
  const value = match?.[1]?.replace(/\s+/g, ' ').trim()

  return value && value.toLowerCase() !== 'value' ? field(value, 'High') : emptyField
}

function extractWithLocalRules(documentText: string): ExtractedData {
  const text = documentText.replace(/\s+/g, ' ').trim()
  const tableLabels = ['Student Name', 'Degree Title', 'Institution', 'Field of Study', 'Grade', 'Date of Award', 'Student ID', 'Registrar']
  const studentName = matchTableValue(documentText, ['Student Name'])
  const degreeTitle = matchTableValue(documentText, ['Degree Title', 'Qualification', 'Award'])
  const institution = matchTableValue(documentText, ['Institution', 'University', 'College'])
  const fieldOfStudy = matchTableValue(documentText, ['Field of Study', 'Programme', 'Program', 'Course'])
  const grade = matchTableValue(documentText, ['Grade', 'Classification', 'Result'])
  const dateOfAward = matchTableValue(documentText, ['Date of Award', 'Award Date'])
  const flattenedStudentName = matchFlattenedTableValue(text, 'Student Name', tableLabels.filter((label) => label !== 'Student Name'))
  const flattenedDegreeTitle = matchFlattenedTableValue(text, 'Degree Title', tableLabels.filter((label) => label !== 'Degree Title'))
  const flattenedInstitution = matchFlattenedTableValue(text, 'Institution', tableLabels.filter((label) => label !== 'Institution'))
  const flattenedFieldOfStudy = matchFlattenedTableValue(text, 'Field of Study', tableLabels.filter((label) => label !== 'Field of Study'))
  const flattenedGrade = matchFlattenedTableValue(text, 'Grade', tableLabels.filter((label) => label !== 'Grade'))
  const flattenedDateOfAward = matchFlattenedTableValue(text, 'Date of Award', tableLabels.filter((label) => label !== 'Date of Award'))

  return {
    studentName: studentName.value ? studentName : flattenedStudentName.value ? flattenedStudentName : matchValue(text, [
      /(?:student name|name)\s*[:\-]\s*([A-Za-z.'-]+(?:\s+[A-Za-z.'-]+){1,4})/i,
      /(?:awarded to|presented to|certifies that|this is to certify that)\s+([A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.'-]+){1,4})/i,
    ]),
    degreeTitle: degreeTitle.value ? degreeTitle : flattenedDegreeTitle.value ? flattenedDegreeTitle : matchValue(text, [
      /(?:degree|qualification|award)\s*[:\-]\s*([^,.]+)/i,
      /(Bachelor(?:'s)?\s+[^,.]+|Master(?:'s)?\s+[^,.]+|Doctor(?:ate)?\s+[^,.]+|Diploma\s+[^,.]+|Certificate\s+[^,.]+)/i,
    ]),
    institution: institution.value ? institution : flattenedInstitution.value ? flattenedInstitution : matchValue(text, [
      /(?:institution|university|college)\s*[:\-]\s*([^,.]+)/i,
      /(?:at|from)\s+(?:the\s+)?([A-Z][A-Za-z&.' -]+(?:University|College|Institute|School)[A-Za-z&.' -]*?)(?:\s+Field|\s+Grade|\s+Date|[,.]|$)/,
    ]),
    fieldOfStudy: fieldOfStudy.value ? fieldOfStudy : flattenedFieldOfStudy.value ? flattenedFieldOfStudy : matchValue(text, [
      /(?:field of study|programme|program|course)\s*[:\-]\s*([^,.]+)/i,
      /(?:in)\s+(Computer Science|Engineering|Business|Law|Medicine|Accounting|Finance|Economics|Mathematics|Physics|Chemistry|Biology|Education|Arts|Design|Data Science|Information Technology)(?:\s+at|[,.]|$)/i,
    ]),
    grade: grade.value ? grade : flattenedGrade.value ? flattenedGrade : matchValue(text, [
      /(?:grade|classification|class|result)\s*[:\-]\s*([A-Za-z0-9 .+-]+)/i,
      /(First Class Honours|Second Class Honours|Distinction|Merit|Pass|Cum Laude|Magna Cum Laude|Summa Cum Laude)/i,
    ]),
    dateOfAward: dateOfAward.value ? dateOfAward : flattenedDateOfAward.value ? flattenedDateOfAward : matchValue(text, [
      /(?:date of award|awarded on|conferred on|date)\s*[:\-]?\s*([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4}|[A-Za-z]+\s+[0-9]{1,2},?\s+[0-9]{4}|[0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}\/[0-9]{1,2}\/[0-9]{2,4})/i,
    ]),
  }
}

export async function POST(req: Request) {
  let documentTextForFallback = ''

  try {
    const { documentText, prompt } = await req.json()

    if (!documentText || typeof documentText !== 'string') {
      return NextResponse.json(
        { error: 'Missing documentText in extraction request' },
        { status: 400 }
      )
    }

    documentTextForFallback = documentText

    const ollamaUrl = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434'
    const model = process.env.OLLAMA_MODEL ?? 'phi3:mini'

    const response = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        stream: false,
        format: 'json',
        prompt: `${prompt}\n\nDocument text:\n${documentText}`,
      }),
    })

    const data = await response.json()
    console.log('Ollama status:', response.status)
    console.log('Ollama response:', JSON.stringify(data).slice(0, 300))

    if (!response.ok) {
      return NextResponse.json({
        text: JSON.stringify(extractWithLocalRules(documentText)),
        fallback: true,
        detail: JSON.stringify(data),
      })
    }

    return NextResponse.json({ text: data.response })
  } catch (error) {
    // ✅ Log the actual error, not just a generic message
    console.error('Route error:', error)

    try {
      return NextResponse.json({
        text: JSON.stringify(extractWithLocalRules(documentTextForFallback)),
        fallback: true,
        detail: String(error),
      })
    } catch {
      return NextResponse.json(
        { error: 'Extraction failed', detail: String(error) },
        { status: 500 }
      )
    }
  }
}
