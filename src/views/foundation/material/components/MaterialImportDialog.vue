<template>
    <!-- 耗材档案新增/更新导入：布局对齐到货验收 apply 弹窗 -->
    <div v-if="upload.open" class="local-modal-mask material-import-mask">
      <div class="local-modal-content apply-modal-root-content material-import-content">
        <div class="modal-header">
          <div class="modal-header-left">
            <div class="modal-title">{{ upload.title }}</div>
            <span v-if="upload.mode === 'add'" class="material-import-header-tip" :title="addImportTip">
              {{ addImportTip }}
            </span>
            <span v-else class="material-import-header-tip" :title="updateImportTip">
              {{ updateImportTip }}
            </span>
          </div>
          <el-button size="small" class="close-btn" @click="closeMaterialImport">关闭</el-button>
        </div>

        <div class="material-import-body">
          <el-row :gutter="0" class="list-toolbar apply-modal-toolbar material-import-toolbar">
            <div class="list-toolbar-left">
              <span class="apply-modal-detail-title">解析结果</span>
              <el-upload
                ref="materialImportUpload"
                class="material-import-upload-btn material-import-upload-inline"
                :limit="1"
                accept=".xlsx, .xls"
                :disabled="upload.isUploading"
                :http-request="noopMaterialImportUpload"
                :on-change="handleMaterialImportFileChange"
                :on-remove="handleMaterialImportFileRemove"
                :on-exceed="handleMaterialImportExceed"
                :show-file-list="true"
                :auto-upload="false"
              >
                <el-button size="small" type="primary" plain icon="el-icon-upload2" :disabled="upload.isUploading">
                  点击上传
                </el-button>
              </el-upload>
              <el-button
                type="primary"
                size="small"
                class="spd-btn spd-btn--primary"
                icon="el-icon-view"
                :loading="upload.isUploading"
                :disabled="!upload.pendingFile || upload.isUploading"
                @click="submitMaterialImportFlow"
              >校验解析</el-button>
              <el-button
                type="success"
                size="small"
                class="spd-btn"
                icon="el-icon-check"
                :loading="upload.isUploading"
                :disabled="!canConfirmMaterialImport"
                @click="confirmMaterialImport"
              >确认导入</el-button>
              <el-button
                type="primary"
                size="small"
                plain
                icon="el-icon-download"
                :disabled="!(importPreview.rows && importPreview.rows.length)"
                @click="exportMaterialImportPreview"
              >导出解析结果</el-button>
              <el-select
                v-model="importPreview.resultFilter"
                size="small"
                class="material-import-result-filter"
                placeholder="全部"
                @change="handleMaterialImportFilterChange"
              >
                <el-option label="全部" value="all" />
                <el-option label="已通过" value="pass" />
                <el-option label="未通过" value="fail" />
              </el-select>
            </div>
            <div class="list-toolbar-right material-import-upload-right">
              <el-button
                type="primary"
                size="small"
                class="spd-btn spd-btn--primary"
                icon="el-icon-download"
                @click="downloadMaterialImportTemplate"
              >{{ upload.mode === 'update' ? '导出待完善档案' : '下载模板' }}</el-button>
            </div>
          </el-row>

          <div class="modal-detail-section apply-modal-table-panel material-import-table-panel">
            <div v-if="importPreview.rows && importPreview.rows.length" class="table-wrapper material-import-table-wrap">
              <el-table
                :key="importPreview.tableKey || 'material-import-table'"
                :data="materialImportPagedRows"
                border
                size="mini"
                class="apply-detail-table material-import-detail-table"
                height="100%"
                style="width:100%"
                :row-class-name="materialImportRowClassName"
                @sort-change="handleMaterialImportSortChange"
              >
                <el-table-column
                  v-for="col in materialImportDisplayColumns"
                  :key="col"
                  :prop="col"
                  :label="materialImportColLabel(col)"
                  :fixed="col === '数据校验结果' || col === '序号' ? 'left' : false"
                  :width="col === '序号' ? 64 : undefined"
                  :min-width="col === '序号' ? undefined : materialImportColMinWidth(col)"
                  :sortable="materialImportColSortable(col) ? 'custom' : false"
                  :align="col === '序号' || col === '数据校验结果' ? 'center' : undefined"
                  :header-align="col === '序号' || col === '数据校验结果' ? 'center' : undefined"
                  show-overflow-tooltip
                >
                  <template slot-scope="scope">
                    <span v-if="col === '序号'">{{ materialImportRowIndex(scope.$index) }}</span>
                    <span v-else-if="col === '数据校验结果'" class="material-import-result-cell">
                      <i
                        v-if="isMaterialImportPass(scope.row)"
                        class="el-icon-success material-import-result-icon is-pass"
                      />
                      <i
                        v-else-if="isMaterialImportFail(scope.row)"
                        class="el-icon-error material-import-result-icon is-fail"
                      />
                      <i
                        v-else-if="isMaterialImportPending(scope.row)"
                        class="el-icon-time material-import-result-icon is-pending"
                      />
                      <span>{{ scope.row[col] }}</span>
                    </span>
                    <span
                      v-else-if="isMaterialImportCodeCol(col)"
                      :class="{ 'material-import-code-auto': !materialImportCodeText(scope.row, col) }"
                    >{{ materialImportCodeDisplay(scope.row, col) }}</span>
                    <span v-else>{{ scope.row[col] }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else class="material-import-empty">
              上传文件后将在此展示明细；点击「校验解析」通过后可确认导入
            </div>
            <div
              v-if="importPreview.rows && importPreview.rows.length"
              class="material-import-pagination"
            >
              <el-pagination
                background
                layout="total, sizes, prev, pager, next, jumper"
                :total="materialImportTotal"
                :current-page.sync="previewPage"
                :page-size.sync="previewPageSize"
                :page-sizes="[10, 20, 50, 100, 200]"
                @size-change="handleMaterialImportPageSizeChange"
                @current-change="handleMaterialImportPageChange"
              />
            </div>
          </div>
        </div>
      </div>

      <el-dialog
        :title="upload.progressTitle || '校验解析进度'"
        :visible.sync="upload.validateProgressVisible"
        width="420px"
        append-to-body
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        :show-close="!upload.isUploading"
        custom-class="material-import-progress-dialog"
      >
        <div class="material-import-progress-dialog-body">
          <el-progress
            :percentage="upload.validateProgress"
            :stroke-width="16"
            :status="upload.validateProgressStatus"
            :text-inside="true"
            color="#67C23A"
          />
          <div class="material-import-progress-dialog-text">{{ upload.validateProgressText }}</div>
          <div v-if="upload.validateProgressHint" class="material-import-progress-dialog-hint">
            {{ upload.validateProgressHint }}
          </div>
        </div>
      </el-dialog>
    </div>
</template>

<script>
import hostProxyMixin from './hostProxyMixin'

const ADD_IMPORT_TIP = '新增导入：请按模板填写；产品名称、规格、单位、单价、库房分类编码、财务分类编码、生产厂家、供应商为必填；主数据须与系统已维护一致；产品编码不填则自动生成；HIS系统ID 若填写且已存在则整单拒绝。'
const UPDATE_IMPORT_TIP = '三步：导出档案 → 发给供应商完善 → 把填好的文件上传回来。有勾选只导出勾选的，没勾选则导出当前查询全部。请勿删除隐藏的档案ID列；空着的格子表示不改。耗材编码不会被更新。'

const COL_CODE_FULL = '1产品编码（如不填写系统自动生成）'
const COL_NAME = '2产品名称'
const COL_MODEL = '4型号'
const COL_SUPPLIER_FULL = '12供应商（名称与系统中供应商名称一致否则无法导入）'

export default {
  name: 'MaterialImportDialog',
  mixins: [hostProxyMixin],
  inheritAttrs: false,
  data() {
    return {
      addImportTip: ADD_IMPORT_TIP,
      updateImportTip: UPDATE_IMPORT_TIP,
      previewPage: 1,
      previewPageSize: 10,
      previewSortProp: '',
      previewSortOrder: null
    }
  },
  computed: {
    /** 全部行校验通过后才可确认导入 */
    canConfirmMaterialImport() {
      const u = this.upload || {}
      if (!u.validated || !u.valid || u.isUploading) {
        return false
      }
      const rows = (this.importPreview && this.importPreview.rows) || []
      if (!rows.length) {
        return false
      }
      return rows.every((row) => {
        const s = String((row && (row['数据校验结果'] || row.validationResult)) || '')
        if (!s || s.indexOf('空行') === 0) {
          return true
        }
        return s === '校验通过' || s.indexOf('校验通过') === 0 || s === '导入成功'
      })
    },
    materialImportDisplayColumns() {
      const cols = (this.importPreview && this.importPreview.columns) || []
      const out = []
      let insertedSeq = false
      cols.forEach((col) => {
        if (col === '序号') {
          return
        }
        out.push(col)
        // 数据校验结果后、产品编码前插入序号
        if (!insertedSeq && col === '数据校验结果') {
          out.push('序号')
          insertedSeq = true
        }
      })
      if (!insertedSeq) {
        out.unshift('序号')
      }
      return out
    },
    materialImportFilteredRows() {
      const rows = (this.importPreview && this.importPreview.rows) || []
      const filter = (this.importPreview && this.importPreview.resultFilter) || 'all'
      if (filter === 'pass') {
        return rows.filter((row) => this.isMaterialImportPass(row))
      }
      if (filter === 'fail') {
        return rows.filter((row) => this.isMaterialImportFail(row))
      }
      return rows
    },
    materialImportTotal() {
      return this.materialImportFilteredRows.length
    },
    materialImportSortedRows() {
      const rows = this.materialImportFilteredRows
      const prop = this.previewSortProp
      const order = this.previewSortOrder
      if (!prop || !order || prop === '序号') {
        return rows
      }
      const factor = order === 'ascending' ? 1 : -1
      return rows.slice().sort((a, b) => {
        const va = a && a[prop] != null ? String(a[prop]) : ''
        const vb = b && b[prop] != null ? String(b[prop]) : ''
        return va.localeCompare(vb, 'zh-CN', { numeric: true, sensitivity: 'base' }) * factor
      })
    },
    materialImportPagedRows() {
      const rows = this.materialImportSortedRows
      const size = this.previewPageSize || 10
      const page = this.previewPage || 1
      const start = (page - 1) * size
      return rows.slice(start, start + size)
    }
  },
  watch: {
    'importPreview.rows'(val) {
      this.previewPage = 1
      this.previewSortProp = ''
      this.previewSortOrder = null
      if (this.importPreview) {
        this.importPreview.resultFilter = this.importPreview.resultFilter || 'all'
      }
      if (val && val.length && this.previewPageSize) {
        const maxPage = Math.max(1, Math.ceil(val.length / this.previewPageSize))
        if (this.previewPage > maxPage) {
          this.previewPage = maxPage
        }
      }
    },
    'importPreview.resultFilter'() {
      this.previewPage = 1
    }
  },
  methods: {
    handleMaterialImportFilterChange() {
      this.previewPage = 1
    },
    materialImportRowIndex(pageIndex) {
      const size = this.previewPageSize || 10
      const page = this.previewPage || 1
      return (page - 1) * size + pageIndex + 1
    },
    isMaterialImportCodeCol(col) {
      const c = String(col || '')
      return c === COL_CODE_FULL || c.indexOf('1产品编码') === 0 || c === '产品编码' || c === '耗材编码'
    },
    materialImportCodeText(row, col) {
      const v = row && col != null ? row[col] : ''
      return v != null ? String(v).trim() : ''
    },
    materialImportCodeDisplay(row, col) {
      const t = this.materialImportCodeText(row, col)
      return t || '自动生成'
    },
    /** 预览表头：去掉括号说明，统一成「27.高值标识」这种短名 */
    materialImportColLabel(col) {
      let c = String(col || '').trim()
      if (!c) {
        return ''
      }
      if (c === '序号' || c === '数据校验结果') {
        return c
      }
      c = c.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim()
      c = c.replace(/\s+/g, ' ').trim()
      c = c.replace(/^(\d+)[\.．、\s]*/, '$1.')
      return c
    },
    materialImportColSortable(col) {
      const c = String(col || '')
      return c === COL_NAME || c === COL_MODEL || c === '产品名称' || c === '型号' || c === '名称'
    },
    /** 明细列宽：按短标题给足间距，避免标识类列挤在一起 */
    materialImportColMinWidth(col) {
      const c = String(col || '')
      const label = this.materialImportColLabel(col)
      const byLabel = Math.ceil((label || '').length * 14) + 36
      if (c === '数据校验结果') return 120
      if (c === '序号') return 64
      if (c === COL_CODE_FULL || c.indexOf('1产品编码') === 0) return 110
      if (c === COL_NAME || c === '产品名称' || c === '名称') return 160
      if (c.indexOf('3规格') === 0 || c === '规格') return 120
      if (c === COL_MODEL || c === '型号') return 120
      if (c.indexOf('5单位') === 0 || c === '单位') return 80
      if (c.indexOf('6单价') === 0 || c === '单价') return 88
      if (c.indexOf('7包装') === 0) return 100
      if (c.indexOf('8存储') === 0) return 100
      if (c.indexOf('9库房') === 0) return 120
      if (c.indexOf('10财务') === 0) return 120
      if (c.indexOf('11生产厂家') === 0 || c === '生产厂家') return 150
      if (c === COL_SUPPLIER_FULL || c.indexOf('12供应商') === 0 || c === '供应商') return 140
      if (c.indexOf('13医疗器械注册证名称') === 0 || c.indexOf('注册证名称') >= 0) return 160
      if (c.indexOf('14医疗器械注册证号') === 0 || c.indexOf('注册证号') >= 0) return 140
      if (c.indexOf('15注册证效期') === 0) return 120
      if (c.indexOf('16中标价格') === 0) return 100
      if (c.indexOf('17中标编号') === 0) return 120
      if (c.indexOf('18品牌') === 0) return 90
      if (c.indexOf('19产地') === 0) return 90
      if (c.indexOf('20UDI') === 0) return 130
      if (c.indexOf('21医保名称') === 0) return 130
      if (c.indexOf('22医保编码') === 0) return 120
      if (c.indexOf('23阳光') === 0) return 140
      if (c.indexOf('24阳采') === 0) return 150
      if (c.indexOf('25带量') === 0) return Math.max(108, byLabel)
      if (c.indexOf('26仓库') === 0) return Math.max(110, byLabel)
      if (c.indexOf('27高值') === 0 || c.indexOf('28跟台') === 0 || c.indexOf('29临购') === 0) {
        return Math.max(112, byLabel)
      }
      if (c.indexOf('30计费') === 0) return Math.max(100, byLabel)
      if (c.indexOf('31') === 0) return Math.max(120, byLabel)
      if (c.indexOf('32HIS收费编码') === 0) return 120
      if (c.indexOf('33HIS收费名称') === 0) return 140
      if (c.indexOf('34HIS收费规格') === 0) return 120
      if (c.indexOf('35HIS收费价格') === 0) return 110
      if (c.indexOf('36HIS') === 0 || c.indexOf('37HIS') === 0 || c.indexOf('38HIS') === 0) return 150
      return Math.max(96, Math.min(byLabel, 200))
    },
    handleMaterialImportSortChange({ prop, order }) {
      this.previewSortProp = order ? prop : ''
      this.previewSortOrder = order || null
      this.previewPage = 1
    },
    handleMaterialImportPageSizeChange() {
      this.previewPage = 1
    },
    handleMaterialImportPageChange() {},
    materialImportResultText(row) {
      return String((row && (row['数据校验结果'] || row.validationResult)) || '')
    },
    isMaterialImportPass(row) {
      const s = this.materialImportResultText(row)
      return s === '校验通过' || s.indexOf('校验通过') === 0 || s === '导入成功'
    },
    isMaterialImportPending(row) {
      const s = this.materialImportResultText(row)
      return !s || s === '待校验' || s.indexOf('待校验') === 0
    },
    isMaterialImportFail(row) {
      const s = this.materialImportResultText(row)
      if (!s || s.indexOf('空行') === 0 || this.isMaterialImportPending(row)) {
        return false
      }
      return !this.isMaterialImportPass(row)
    },
    materialImportRowClassName({ row }) {
      const s = this.materialImportResultText(row)
      if (!s || s.indexOf('空行') === 0) {
        return 'material-import-row-skip'
      }
      if (this.isMaterialImportPending(row)) {
        return 'material-import-row-pending'
      }
      if (this.isMaterialImportPass(row)) {
        return 'material-import-row-ok'
      }
      return 'material-import-row-error'
    }
  }
}
</script>

<style scoped>
.modal-header-left {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 10px;
  padding-right: 12px;
  flex-wrap: nowrap;
  overflow: hidden;
}
.modal-header-left .modal-title {
  flex-shrink: 0;
  white-space: nowrap;
}
.material-import-header-tip {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  font-weight: 400;
  color: #e6a23c;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.material-import-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.material-import-toolbar {
  flex-shrink: 0;
  margin: 0 0 6px !important;
}
.material-import-upload-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
}
.material-import-upload-inline {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  flex-wrap: nowrap;
  vertical-align: middle;
}
.material-import-progress-dialog-body {
  padding: 4px 4px 8px;
}
.material-import-progress-dialog-body >>> .el-progress-bar__inner {
  background-color: #67c23a !important;
}
.material-import-progress-dialog-text {
  margin-top: 12px;
  font-size: 13px;
  color: #303133;
  text-align: center;
  line-height: 1.5;
}
.material-import-progress-dialog-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
  text-align: center;
  line-height: 1.4;
}
.material-import-upload-btn >>> .el-upload {
  display: inline-block;
  flex-shrink: 0;
}
.material-import-upload-btn >>> .el-upload-list {
  display: inline-flex;
  align-items: center;
  margin: 0 0 0 8px !important;
  padding: 0;
  flex-wrap: nowrap;
}
.material-import-upload-btn >>> .el-upload-list__item {
  margin: 0 !important;
  padding: 0 4px;
  line-height: 28px;
  height: 28px;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.material-import-upload-btn >>> .el-upload-list__item .el-icon-close,
.material-import-upload-btn >>> .el-upload-list__item .el-icon-close-tip {
  top: 6px;
}
.material-import-table-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.material-import-table-wrap {
  flex: 1;
  min-height: 240px;
  overflow: hidden;
  position: relative;
}
.material-import-result-filter {
  width: 110px;
  margin-left: 0;
  vertical-align: middle;
}
.material-import-pagination {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 4px 4px 0;
  min-height: 36px;
  margin: 0;
  border-top: 1px solid #ebeef5;
  background: #fff;
  box-sizing: border-box;
  overflow: visible;
  z-index: 2;
}
.material-import-pagination >>> .el-pagination {
  padding: 2px 0;
  white-space: nowrap;
  font-weight: 400;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  line-height: 28px;
}
.material-import-pagination >>> .el-pagination .el-pager {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}
.material-import-pagination >>> .el-pagination .el-pager li,
.material-import-pagination >>> .el-pagination .btn-prev,
.material-import-pagination >>> .el-pagination .btn-next {
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
  font-weight: 400 !important;
  margin: 0 3px !important;
  padding: 0 !important;
  box-sizing: border-box !important;
  vertical-align: middle;
}
.material-import-pagination >>> .el-pagination .el-pager li.active {
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
}
.material-import-pagination >>> .el-pagination .el-pagination__total,
.material-import-pagination >>> .el-pagination .el-pagination__sizes,
.material-import-pagination >>> .el-pagination .el-pagination__jump {
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
  margin: 0 6px 0 0 !important;
  vertical-align: middle;
}
.material-import-pagination >>> .el-pagination .el-pagination__sizes .el-input,
.material-import-pagination >>> .el-pagination .el-pagination__editor.el-input {
  margin: 0;
  height: 28px !important;
}
.material-import-pagination >>> .el-pagination .el-pagination__sizes .el-input__inner,
.material-import-pagination >>> .el-pagination .el-pagination__editor.el-input .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}
.material-import-table-wrap >>> .el-table th > .cell {
  white-space: nowrap !important;
  word-break: keep-all;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 36px !important;
  line-height: 20px !important;
  padding-left: 10px !important;
  padding-right: 10px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
.material-import-table-wrap >>> .el-table td > .cell {
  white-space: nowrap;
  word-break: keep-all;
  padding-left: 10px !important;
  padding-right: 10px !important;
}
/* 数据校验列内容强制水平居中（含固定列副本） */
.material-import-table-wrap >>> .el-table td.is-center > .cell,
.material-import-table-wrap >>> .el-table .el-table__fixed-body-wrapper td.is-center > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
}
.material-import-table-wrap >>> .el-table .el-table__header-wrapper th,
.material-import-table-wrap >>> .el-table .el-table__fixed-header-wrapper th {
  height: 36px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  vertical-align: middle !important;
}
/* 排序箭头与无排序表头垂直对齐（同列表主表：caret 高度贴近表头行高） */
.material-import-table-wrap >>> .el-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
  margin-top: 0 !important;
}
.material-import-table-wrap >>> .el-table .sort-caret {
  left: 7px !important;
}
.material-import-table-wrap >>> .el-table .sort-caret.ascending {
  top: 5px !important;
}
.material-import-table-wrap >>> .el-table .sort-caret.descending {
  bottom: 7px !important;
}
.material-import-code-auto {
  color: #909399;
  font-style: italic;
}
/* 横向滚动条盖在左侧固定列之上，并再下移一点避免贴死末行 */
.material-import-table-wrap >>> .el-table__body-wrapper {
  z-index: 3 !important;
  position: relative !important;
  padding-bottom: 12px !important;
  box-sizing: border-box !important;
}
.material-import-table-wrap >>> .el-table__fixed,
.material-import-table-wrap >>> .el-table__fixed-right {
  height: auto !important;
  bottom: 22px !important;
  pointer-events: none;
}
.material-import-table-wrap >>> .el-table__fixed .el-table__fixed-header-wrapper,
.material-import-table-wrap >>> .el-table__fixed .el-table__fixed-body-wrapper,
.material-import-table-wrap >>> .el-table__fixed-right .el-table__fixed-header-wrapper,
.material-import-table-wrap >>> .el-table__fixed-right .el-table__fixed-body-wrapper {
  pointer-events: auto;
}
.material-import-table-wrap >>> .el-table__body-wrapper::-webkit-scrollbar {
  height: 12px !important;
  width: 8px !important;
}
.material-import-table-wrap >>> .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
}
.material-import-table-wrap >>> .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
}
.material-import-empty {
  flex: 1;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 13px;
  background: #fafafa;
  border: 1px dashed #e4e7ed;
  border-radius: 4px;
}
.material-import-result-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  max-width: 100%;
}
.material-import-result-icon {
  font-size: 14px;
  flex-shrink: 0;
}
.material-import-result-icon.is-pass {
  color: #67c23a;
}
.material-import-result-icon.is-fail {
  color: #f56c6c;
}
.material-import-result-icon.is-pending {
  color: #909399;
}
.material-import-content >>> .material-import-row-error > td {
  background: #fef0f0 !important;
}
.material-import-content >>> .material-import-row-ok > td {
  background: #f0f9eb !important;
}
.material-import-content >>> .material-import-row-pending > td {
  background: #fff !important;
}
.material-import-content >>> .material-import-row-skip > td {
  background: #fafafa !important;
  color: #909399;
}
</style>
