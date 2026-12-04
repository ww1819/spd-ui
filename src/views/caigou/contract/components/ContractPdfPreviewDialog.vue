<template>
  <div v-show="visible" class="local-modal-mask contract-pdf-modal-mask">
    <div class="local-modal-content apply-modal-root-content contract-pdf-modal-content">
      <div class="modal-header">
        <div class="modal-title">{{ modalTitle }}</div>
        <el-button size="small" class="close-btn" @click="handleClose">关闭</el-button>
      </div>
      <div class="contract-pdf-modal-body">
        <div class="contract-pdf-layout">
          <aside class="contract-pdf-file-list">
            <div class="contract-pdf-file-list-title">附件</div>
            <div
              v-for="(file, idx) in fileList"
              :key="(file.filePath || '') + '-' + idx"
              class="contract-pdf-file-item"
              :class="{ active: idx === activeIndex }"
              @click="selectFile(idx)"
            >
              <span class="contract-pdf-file-name" :title="file.fileName || 'contract.pdf'">{{ file.fileName || 'contract.pdf' }}</span>
            </div>
            <div v-if="!fileList.length" class="contract-pdf-file-empty">暂无附件</div>
          </aside>
          <div class="contract-pdf-main">
            <iframe
              v-if="previewUrl"
              class="contract-pdf-preview-frame"
              :src="previewUrl"
              title="合同PDF预览"
            />
            <div v-else class="contract-pdf-preview-empty">暂无合同 PDF</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getContract } from '@/api/caigou/contract'

export default {
  name: 'ContractPdfPreviewDialog',
  data() {
    return {
      visible: false,
      billNo: '',
      fileList: [],
      activeIndex: -1,
      previewUrl: ''
    }
  },
  computed: {
    modalTitle() {
      return this.billNo ? ('预览合同-' + this.billNo) : '预览合同'
    }
  },
  methods: {
    normalizePdfFiles(row) {
      const list = []
      if (!row) return list
      if (row.pdfFiles) {
        try {
          const arr = typeof row.pdfFiles === 'string' ? JSON.parse(row.pdfFiles) : row.pdfFiles
          if (Array.isArray(arr)) {
            arr.forEach((item) => {
              if (!item) return
              const filePath = item.filePath || item.path || ''
              if (!filePath) return
              list.push({
                fileName: item.fileName || item.name || 'contract.pdf',
                filePath
              })
            })
          }
        } catch (e) { /* ignore */ }
      }
      if (!list.length && row.pdfFilePath) {
        list.push({
          fileName: row.pdfFileName || 'contract.pdf',
          filePath: row.pdfFilePath
        })
      }
      return list
    },
    buildPdfPreviewUrl(filePath) {
      if (!filePath) return ''
      const path = String(filePath).trim()
      let url = path
      if (!/^https?:\/\//i.test(path)) {
        const base = (process.env.VUE_APP_BASE_API || '').replace(/\/$/, '')
        url = path.startsWith('/') ? (base + path) : (base + '/' + path)
      }
      if (!/#/.test(url)) url += '#navpanes=1&zoom=125'
      return url
    },
    applyFiles(row) {
      const files = this.normalizePdfFiles(row)
      this.billNo = (row && row.billNo) || ''
      this.fileList = files
      this.activeIndex = files.length ? 0 : -1
      this.previewUrl = files.length ? this.buildPdfPreviewUrl(files[0].filePath) : ''
      this.visible = true
    },
    open(row) {
      if (!row || row.id == null) return false
      const files = this.normalizePdfFiles(row)
      if (!files.length) return false
      this.applyFiles(row)
      getContract(row.id).then((res) => {
        const detail = (res && res.data) || row
        this.applyFiles(detail)
      }).catch(() => {})
      return true
    },
    selectFile(idx) {
      if (idx < 0 || idx >= this.fileList.length) return
      this.activeIndex = idx
      this.previewUrl = this.buildPdfPreviewUrl(this.fileList[idx].filePath)
    },
    handleClose() {
      this.visible = false
      this.billNo = ''
      this.fileList = []
      this.activeIndex = -1
      this.previewUrl = ''
      this.$emit('close')
    },
    hasPdf(row) {
      return this.normalizePdfFiles(row).length > 0
    }
  }
}
</script>

<style scoped>
.contract-pdf-modal-content {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.contract-pdf-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  box-sizing: border-box;
  overflow: hidden;
}
.contract-pdf-layout {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.contract-pdf-file-list {
  width: 220px;
  flex: 0 0 220px;
  border-right: 1px solid #ebeef5;
  background: #f8fafc;
  overflow: auto;
  padding: 0 0 8px;
}
.contract-pdf-file-list-title {
  padding: 10px 12px 6px;
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
}
.contract-pdf-file-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px 8px 12px;
  font-size: 13px;
  color: #303133;
  cursor: pointer;
  line-height: 1.4;
}
.contract-pdf-file-item:hover {
  background: #eef2ff;
}
.contract-pdf-file-item.active {
  background: #dbeafe;
  color: #1d4ed8;
  font-weight: 600;
}
.contract-pdf-file-name {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.contract-pdf-file-empty {
  padding: 16px 12px;
  color: #909399;
  font-size: 13px;
}
.contract-pdf-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 12px 14px 14px;
  box-sizing: border-box;
  overflow: hidden;
}
.contract-pdf-preview-frame {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #f5f7fa;
}
.contract-pdf-preview-empty {
  flex: 1 1 auto;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
}
</style>
