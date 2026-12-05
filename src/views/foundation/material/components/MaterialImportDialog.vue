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
                @click="submitMaterialImportFlow"
              >校验解析</el-button>
              <el-button
                type="success"
                size="small"
                class="spd-btn"
                icon="el-icon-check"
                :loading="upload.isUploading"
                :disabled="!upload.validated || !upload.valid || upload.isUploading"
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
            <el-alert
              v-if="upload.validated && !upload.valid && upload.errors && upload.errors.length"
              type="error"
              :closable="false"
              show-icon
              style="margin-bottom:8px;flex-shrink:0;"
              :title="'整单未通过：' + upload.errors.slice(0, 3).join('；') + (upload.errors.length > 3 ? '…' : '')"
            />
            <div v-if="importPreview.rows && importPreview.rows.length" class="table-wrapper material-import-table-wrap">
              <el-table
                :data="materialImportPagedRows"
                border
                size="mini"
                class="apply-detail-table"
                height="100%"
                style="width:100%"
                :row-class-name="materialImportRowClassName"
                :cell-class-name="materialImportCellClassName"
                @sort-change="handleMaterialImportSortChange"
              >
                <el-table-column
                  v-for="col in importPreview.columns"
                  :key="col"
                  :prop="col"
                  :label="materialImportColLabel(col)"
                  :fixed="col === '数据校验结果' ? 'left' : false"
                  :min-width="materialImportColMinWidth(col)"
                  :sortable="materialImportColSortable(col) ? 'custom' : false"
                  show-overflow-tooltip
                >
                  <template slot-scope="scope">
                    <span v-if="col === '数据校验结果'" class="material-import-result-cell">
                      <i
                        v-if="isMaterialImportPass(scope.row)"
                        class="el-icon-success material-import-result-icon is-pass"
                      />
                      <i
                        v-else-if="isMaterialImportFail(scope.row)"
                        class="el-icon-error material-import-result-icon is-fail"
                      />
                      <span>{{ scope.row[col] }}</span>
                    </span>
                    <span v-else>{{ scope.row[col] }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else class="material-import-empty">
              上传文件并点击「校验解析」后，将在此展示全部列与校验结果
            </div>
            <div
              v-if="importPreview.rows && importPreview.rows.length"
              class="material-import-pagination"
            >
              <el-pagination
                background
                small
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
    </div>
</template>

<script>
import hostProxyMixin from './hostProxyMixin'

const ADD_IMPORT_TIP = '新增导入：请按模板填写；库房分类编码、财务分类编码、供应商名称须与系统已维护数据一致；产品编码不填则自动生成；HIS系统ID 若填写且已存在则整单拒绝。'
const UPDATE_IMPORT_TIP = '三步：导出档案 → 发给供应商完善 → 把填好的文件上传回来。有勾选只导出勾选的，没勾选则导出当前查询全部。请勿删除隐藏的档案ID列；空着的格子表示不改。耗材编码不会被更新。'

const COL_CODE_FULL = '1产品编码（如不填写系统自动生成）'
const COL_NAME = '2产品名称'
const COL_MODEL = '4型号'
const COL_STORAGE_FULL = '8存储条件（检验试剂）'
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
      previewPageSize: 20,
      previewSortProp: '',
      previewSortOrder: null
    }
  },
  computed: {
    materialImportTotal() {
      const rows = this.importPreview && this.importPreview.rows
      return rows && rows.length ? rows.length : 0
    },
    materialImportSortedRows() {
      const rows = (this.importPreview && this.importPreview.rows) || []
      const prop = this.previewSortProp
      const order = this.previewSortOrder
      if (!prop || !order) {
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
      const size = this.previewPageSize || 20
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
      if (val && val.length && this.previewPageSize) {
        const maxPage = Math.max(1, Math.ceil(val.length / this.previewPageSize))
        if (this.previewPage > maxPage) {
          this.previewPage = maxPage
        }
      }
    }
  },
  methods: {
    materialImportColLabel(col) {
      const c = String(col || '')
      if (c === COL_CODE_FULL || c.indexOf('1产品编码') === 0) {
        return '1.产品编码'
      }
      if (c === COL_STORAGE_FULL || c.indexOf('8存储条件') === 0) {
        return '8存储条件'
      }
      if (c === COL_SUPPLIER_FULL || c.indexOf('12供应商') === 0 || c === '供应商') {
        return '12供应商'
      }
      return c
    },
    materialImportColSortable(col) {
      const c = String(col || '')
      return c === COL_NAME || c === COL_MODEL || c === '产品名称' || c === '型号' || c === '名称'
    },
    /** 明细列宽：短字段收窄、名称/厂家/供应商等加宽，表头单行 */
    materialImportColMinWidth(col) {
      const c = String(col || '')
      const label = this.materialImportColLabel(col)
      if (c === '数据校验结果') return 118
      if (c === COL_CODE_FULL || c.indexOf('1产品编码') === 0) return 110
      if (c === COL_NAME || c === '产品名称' || c === '名称') return 160
      if (c.indexOf('3规格') === 0 || c === '规格') return 120
      if (c === COL_MODEL || c === '型号') return 120
      if (c.indexOf('5单位') === 0 || c === '单位') return 72
      if (c.indexOf('6单价') === 0 || c === '单价') return 80
      if (c.indexOf('7包装') === 0) return 96
      if (c.indexOf('8存储') === 0) return 100
      if (c.indexOf('9库房') === 0) return 118
      if (c.indexOf('10财务') === 0) return 118
      if (c.indexOf('11生产厂家') === 0 || c === '生产厂家') return 150
      if (c === COL_SUPPLIER_FULL || c.indexOf('12供应商') === 0 || c === '供应商') return 160
      if (c.indexOf('13医疗器械注册证名称') === 0 || c.indexOf('注册证名称') >= 0) return 170
      if (c.indexOf('14医疗器械注册证号') === 0 || c.indexOf('注册证号') >= 0) return 140
      if (c.indexOf('15注册证效期') === 0) return 120
      if (c.indexOf('16中标价格') === 0) return 96
      if (c.indexOf('17中标编号') === 0) return 120
      if (c.indexOf('18品牌') === 0) return 90
      if (c.indexOf('19产地') === 0) return 90
      if (c.indexOf('20UDI') === 0) return 130
      if (c.indexOf('21医保名称') === 0) return 130
      if (c.indexOf('22医保编码') === 0) return 120
      if (c.indexOf('23阳光') === 0) return 140
      if (c.indexOf('24阳采') === 0) return 150
      if (c.indexOf('25带量') === 0) return 96
      if (c.indexOf('26仓库') === 0) return 110
      if (c.indexOf('27高值') === 0 || c.indexOf('28跟台') === 0 || c.indexOf('29临购') === 0) return 96
      if (c.indexOf('30计费') === 0) return 90
      if (c.indexOf('31') === 0) return 110
      if (c.indexOf('32HIS收费编码') === 0) return 120
      if (c.indexOf('33HIS收费名称') === 0) return 140
      if (c.indexOf('34HIS收费规格') === 0) return 120
      if (c.indexOf('35HIS收费价格') === 0) return 110
      if (c.indexOf('36HIS') === 0 || c.indexOf('37HIS') === 0 || c.indexOf('38HIS') === 0) return 150
      const byLabel = Math.ceil(label.length * 14) + 28
      return Math.max(90, Math.min(byLabel, 200))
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
    isMaterialImportFail(row) {
      const s = this.materialImportResultText(row)
      if (!s || s.indexOf('空行') === 0) {
        return false
      }
      return !this.isMaterialImportPass(row)
    },
    materialImportRowClassName({ row }) {
      const s = this.materialImportResultText(row)
      if (!s || s.indexOf('空行') === 0) {
        return 'material-import-row-skip'
      }
      if (this.isMaterialImportPass(row)) {
        return 'material-import-row-ok'
      }
      return 'material-import-row-error'
    },
    materialImportCellClassName({ row, column }) {
      const prop = column && (column.property || column.label)
      if (!prop || prop === '数据校验结果') {
        return ''
      }
      const errs = (row && row._errorColumns) || []
      if (Array.isArray(errs) && errs.indexOf(prop) >= 0) {
        return 'material-import-cell-error'
      }
      return ''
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
}
.material-import-pagination {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 8px 4px 2px;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
.material-import-table-wrap >>> .el-table th > .cell {
  white-space: nowrap !important;
  word-break: keep-all;
  line-height: 20px;
  padding-left: 10px;
  padding-right: 10px;
}
.material-import-table-wrap >>> .el-table td > .cell {
  white-space: nowrap;
  word-break: keep-all;
}
.material-import-table-wrap >>> .el-table .el-table__header-wrapper th {
  height: 36px;
  padding-top: 6px;
  padding-bottom: 6px;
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
  gap: 4px;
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
.material-import-content >>> .material-import-row-error > td {
  background: #fef0f0 !important;
}
.material-import-content >>> .material-import-row-ok > td {
  background: #f0f9eb !important;
}
.material-import-content >>> .material-import-row-skip > td {
  background: #fafafa !important;
  color: #909399;
}
.material-import-content >>> .el-table .material-import-cell-error,
.material-import-content >>> .el-table .material-import-row-error > td.material-import-cell-error,
.material-import-content >>> .el-table .material-import-row-ok > td.material-import-cell-error {
  background: #f56c6c !important;
  color: #fff !important;
  font-weight: 600;
  box-shadow: inset 0 0 0 1px #c45656;
}
</style>
