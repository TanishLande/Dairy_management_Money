import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getFullBackupData, convertTableToCSV } from "@/server/queries/backup"
import JSZip from "jszip"
import { todayIST } from "@/lib/dates"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const exportFormat = searchParams.get("format") || "zip"
    const dateStr = todayIST()

    const backupData = await getFullBackupData()

    if (exportFormat === "json") {
      const jsonString = JSON.stringify(backupData, null, 2)
      return new NextResponse(jsonString, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="dairybook_full_backup_${dateStr}.json"`,
        },
      })
    }

    // ZIP of CSVs format
    const zip = new JSZip()
    const tables = backupData.tables

    for (const [tableName, rows] of Object.entries(tables)) {
      const csv = convertTableToCSV(rows as Array<Record<string, unknown>>)
      zip.file(`${tableName}.csv`, csv)
    }

    // Add metadata file
    zip.file(
      "manifest.json",
      JSON.stringify(
        {
          appName: "DairyBook",
          version: backupData.version,
          exportedAt: backupData.exportedAt,
          tablesCount: Object.keys(tables).length,
          recordCounts: Object.fromEntries(
            Object.entries(tables).map(([k, v]) => [k, (v as unknown[]).length])
          ),
        },
        null,
        2
      )
    )

    const zipBuffer = await zip.generateAsync({ type: "nodebuffer" })

    return new NextResponse(zipBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="dairybook_all_tables_${dateStr}.zip"`,
      },
    })
  } catch (err) {
    console.error("[backup/download] Error generating backup:", err)
    return NextResponse.json(
      { error: "Failed to generate backup export" },
      { status: 500 }
    )
  }
}
