<template>
  <div class="app-container list-page finance-invoice-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <more-search-bar
          ref="moreSearchBar"
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          :storage-key="moreSearchStorageKey"
          :default-types="builtInMoreSearchDefaults"
          :auto-load="false"
          @change="onMoreSearchTypesChange"
          @search="handleQuery"
          @reset="resetQuery"
        >
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="moreSearchFieldClass(t)"
          >
            <template v-if="t === 'supplier'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectSupplier v-model="queryParams.supplierId" />
              </div>
            </template>
            <el-input
              v-else-if="t === 'invoiceCode'"
              v-model="queryParams.invoiceCode"
              placeholder="发票代码"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-else-if="t === 'buyerName'"
              v-model="queryParams.buyerName"
              placeholder="购方名称"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-else
              v-model="queryParams.invoiceNo"
              placeholder="发票号码"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
        </more-search-bar>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-item-inline query-item-date-range">
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="yyyy-MM-dd"
                class="query-date-picker"
              />
            </el-form-item>
            <el-form-item prop="auditStatus" class="query-item-inline">
              <el-select v-model="queryParams.auditStatus" placeholder="审核状态" clearable class="more-search-select-wrap">
                <el-option label="待审核" :value="0" />
                <el-option label="已审核" :value="1" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="primary"
          size="small"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['finance:invoice:add']"
        >新增</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--secondary"
          :disabled="single"
          @click="handleUpdate(selectedRow)"
          v-hasPermi="['finance:invoice:edit']"
        >修改</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--danger"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['finance:invoice:remove']"
        >删除</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="invoiceList" class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              @selection-change="handleSelectionChange" :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
      <el-table-column label="发票号码" align="center" prop="invoiceNo" width="120" show-overflow-tooltip />
      <el-table-column label="发票代码" align="center" prop="invoiceCode" width="120" show-overflow-tooltip />
      <el-table-column label="开票日期" align="center" prop="invoiceDate" width="110">
        <template slot-scope="scope">{{ parseTime(scope.row.invoiceDate, '{y}-{m}-{d}') }}</template>
      </el-table-column>
      <el-table-column label="金额" align="right" prop="amount" width="100">
        <template slot-scope="scope">{{ scope.row.amount != null ? this.formatAmount(scope.row.amount) : '--' }}</template>
      </el-table-column>
      <el-table-column label="税额" align="right" prop="taxAmount" width="100">
        <template slot-scope="scope">{{ scope.row.taxAmount != null ? this.formatAmount(scope.row.taxAmount) : '--' }}</template>
      </el-table-column>
      <el-table-column label="价税合计" align="right" prop="totalAmount" width="110">
        <template slot-scope="scope">{{ scope.row.totalAmount != null ? this.formatAmount(scope.row.totalAmount) : '--' }}</template>
      </el-table-column>
      <el-table-column label="供应商" align="center" prop="supplierName" width="140" show-overflow-tooltip />
      <el-table-column label="购方名称" align="center" prop="buyerName" min-width="140" show-overflow-tooltip />
      <el-table-column label="销方名称" align="center" prop="sellerName" min-width="140" show-overflow-tooltip />
      <el-table-column label="审核状态" align="center" prop="auditStatus" width="90">
        <template slot-scope="scope">
          <el-tag :type="scope.row.auditStatus === 1 ? 'success' : 'warning'">{{ scope.row.auditStatus === 1 ? '已审核' : '待审核' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" prop="auditBy" width="90" show-overflow-tooltip />
      <el-table-column label="审核时间" align="center" prop="auditTime" width="160">
        <template slot-scope="scope">{{ scope.row.auditTime ? parseTime(scope.row.auditTime, '{y}-{m}-{d} {h}:{i}') : '--' }}</template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip />
      <el-table-column label="操作" align="center" width="220" class-name="apply-action-col small-padding fixed-width">
        <template slot-scope="scope">
          <el-button size="mini" type="text" icon="el-icon-edit" @click="handleUpdate(scope.row)" v-hasPermi="['finance:invoice:edit']" :disabled="scope.row.auditStatus === 1">修改</el-button>
          <el-button size="mini" type="text" icon="el-icon-check" @click="handleAudit(scope.row)" v-hasPermi="['finance:invoice:audit']" v-if="scope.row.auditStatus !== 1">审核</el-button>
          <el-button size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)" v-hasPermi="['finance:invoice:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="apply-pagination-wrap" ref="paginationWrap">
    <pagination :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
    </div>
    </div>

    <!-- 新增/修改弹窗 -->
    <FinanceInvoiceEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
  </div>
</template>

<script>
import { listInvoice, getInvoice, addInvoice, updateInvoice, delInvoice, auditInvoice } from '@/api/finance/invoice'
import SelectSupplier from '@/components/SelectModel/SelectSupplier'

export default {
  name: 'FinanceInvoice',
  components: {
    SelectSupplier,
    FinanceInvoiceEditDialog: () => import('./components/FinanceInvoiceEditDialog')
  },
  data() {
    return {
      loading: false, // A2：延后拉数前勿卡住转圈
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      mainTableHeight: 400,
      selectedRowMap: {},
      moreSearchTypes: [],
      moreSearchOptions: [
        { label: "发票号码", value: "invoiceNo" },
        { label: "发票代码", value: "invoiceCode" },
        { label: "供应商", value: "supplier" },
        { label: "购方名称", value: "buyerName" }
      ],
      total: 0,
      invoiceList: [],
      title: '',
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        invoiceNo: undefined,
        invoiceCode: undefined,
        auditStatus: undefined,
        supplierId: undefined,
        buyerName: undefined
      },
      form: {},
      selectedRow: null,
      rules: {
        invoiceNo: [{ required: true, message: '请输入发票号码', trigger: 'blur' }]
      }
    }
  },
  computed: {
    moreSearchStorageKey() {
      return 'spd.finance.invoice.moreSearchTypes'
    },
    builtInMoreSearchDefaults() {
      return this.moreSearchOptions.map(o => o.value)
    }
  },
  created() {
    this.moreSearchTypes = this.loadMoreSearchDefaults()
    this.onMoreSearchTypesChange()
  },
  mounted() {
    this.$nextTick(() => {
      this.prefetchEditDialog();
    });
    window.addEventListener('resize', this.onApplyWindowResize)
    this.scheduleApplyLayoutRefresh()
    // A2：先画壳再拉列表
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList()
      })
    })
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize)
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight())
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight())
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/FinanceInvoiceEditDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 1500 });
      } else {
        setTimeout(run, 300);
      }
    },
    /** 打开编辑弹窗：先保证挂载，再用 open 显示（方案 A） */
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.open = true;
          });
        });
        return;
      }
      this.open = true;
    },

    onApplyWindowResize() {
      this.updateMainTableHeight()
    },
    scheduleApplyLayoutRefresh() {
      this.$nextTick(() => {
        this.updateMainTableHeight()
        requestAnimationFrame(() => this.updateMainTableHeight())
      })
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel
      const pagWrap = this.$refs.paginationWrap
      if (!panel || !panel.getBoundingClientRect) return
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height
      if (!panelH) return
      const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8
      const height = Math.max(200, Math.floor(panelH - pagH))
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable
        if (table && table.doLayout) table.doLayout()
        this.$nextTick(() => {
          this.syncApplyTableSticky()
          requestAnimationFrame(() => this.syncApplyTableSticky())
        })
      })
    },
    syncApplyTableSticky() {
      const table = this.$refs.applyMainTable
      const root = table && table.$el
      if (!root) return
      const bodyWrap = root.querySelector('.el-table__body-wrapper')
      if (!bodyWrap) return
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth)
      root.style.setProperty('--apply-v-scrollbar', `${sw}px`)
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : ''
    },
    applyMainRowClassName({ row }) {
      const key = this.getApplyMainRowKey(row)
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'apply-row-selected'
      }
      return ''
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable
      if (!table || !this.invoiceList || !this.invoiceList.length) return
      const keys = this.selectedRowMap || {}
      if (!Object.keys(keys).length) return
      this.invoiceList.forEach((row) => {
        const key = this.getApplyMainRowKey(row)
        if (key && keys[key]) {
          table.toggleRowSelection(row, true)
        }
      })
    },
    getList() {
      this.loading = true
      const params = { ...this.queryParams }
      this.applyMoreSearchToQueryParams(params)
      if (this.dateRange && this.dateRange.length === 2) {
        params.params = {}
        params.params.beginTime = this.dateRange[0]
        params.params.endTime = this.dateRange[1]
      }
      listInvoice(params).then(res => {
        this.invoiceList = res.rows || []
        this.total = res.total || 0
        this.loading = false
        this.$nextTick(() => {
          this.restoreMainPageSelection()
          this.scheduleApplyLayoutRefresh()
        })
      }).catch(() => {
        this.loading = false
        this.scheduleApplyLayoutRefresh()
      })
    },
    cancel() {
      this.open = false
      this.resetForm('form')
      this.form = {}
    },
    reset() {
      this.form = {
        id: undefined,
        invoiceNo: undefined,
        invoiceCode: undefined,
        invoiceDate: undefined,
        amount: undefined,
        taxAmount: undefined,
        totalAmount: undefined,
        supplierId: undefined,
        buyerName: undefined,
        buyerTaxNo: undefined,
        sellerName: undefined,
        sellerTaxNo: undefined,
        remark: undefined,
        auditStatus: 0
      }
      this.resetForm('form')
    },
    handleAdd() {
      this.reset()
      this.showEditDialog()
      this.title = '新增发票'
    },
    handleUpdate(row) {
      this.reset()
      const id = row && row.id ? row.id : (this.ids && this.ids[0])
      if (!id) {
        this.$modal.msgWarning('请选择一条记录')
        return
      }
      getInvoice(id).then(res => {
        this.form = res.data || {}
        this.showEditDialog()
        this.title = this.form.auditStatus === 1 ? '查看发票（已审核不可修改）' : '修改发票'
      })
    },
    calcTotal() {
      const a = parseFloat(this.form.amount)
      const t = parseFloat(this.form.taxAmount)
      if (!isNaN(a) || !isNaN(t)) {
        this.form.totalAmount = (isNaN(a) ? 0 : a) + (isNaN(t) ? 0 : t)
      }
    },
    submitForm() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        if (this.form.id) {
          updateInvoice(this.form).then(() => {
            this.$modal.msgSuccess('修改成功')
            this.open = false
            this.getList()
          })
        } else {
          addInvoice(this.form).then(() => {
            this.$modal.msgSuccess('新增成功')
            this.open = false
            this.getList()
          })
        }
      })
    },
    handleAudit(row) {
      const id = row.id
      this.$modal.confirm('是否确认审核该发票？审核后将不可再修改发票信息。').then(() => {
        return auditInvoice(id)
      }).then(() => {
        this.$modal.msgSuccess('审核成功')
        this.getList()
      }).catch(() => {})
    },
    handleDelete(row) {
      const ids = row && row.id ? [row.id] : this.ids
      if (!ids || !ids.length) {
        this.$modal.msgWarning('请选择要删除的记录')
        return
      }
      this.$modal.confirm('是否确认删除所选发票？').then(() => {
        return delInvoice(ids[0])
      }).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
    },
    handleSelectionChange(selection) {
      const pageKeys = (this.invoiceList || [])
        .map((row) => this.getApplyMainRowKey(row))
        .filter(Boolean)
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key)
        }
      })
      ;(selection || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row)
        if (key) {
          this.$set(this.selectedRowMap, key, row)
        }
      })
      this.ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key)
        return Number.isNaN(n) ? key : n
      })
      this.single = this.ids.length !== 1
      this.multiple = !this.ids.length
      this.selectedRow = this.ids.length === 1 ? this.selectedRowMap[String(this.ids[0])] : null
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.dateRange = []
      this.resetForm('queryForm')
      this.moreSearchTypes = this.loadMoreSearchDefaults()
      this.onMoreSearchTypesChange()
      this.handleQuery()
    },
    moreSearchFieldClass(t) {
      if (t === 'supplier') {
        return 'more-search-field--select'
      }
      return 'more-search-field--text'
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar
      if (bar && typeof bar.loadDefaults === 'function') {
        return bar.loadDefaults()
      }
      const fallback = this.builtInMoreSearchDefaults.slice()
      try {
        const raw = localStorage.getItem(this.moreSearchStorageKey)
        if (!raw) return fallback
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return fallback
        const allow = new Set(this.moreSearchOptions.map(o => o.value))
        const cleaned = parsed.filter(v => allow.has(v))
        return cleaned.length ? cleaned : fallback
      } catch (e) {
        return fallback
      }
    },
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || [])
      const map = {
        invoiceNo: 'invoiceNo',
        invoiceCode: 'invoiceCode',
        supplier: 'supplierId',
        buyerName: 'buyerName'
      }
      Object.keys(map).forEach((type) => {
        if (!set.has(type)) {
          target[map[type]] = null
        }
      })
    },
    onMoreSearchTypesChange() {
      this.applyMoreSearchToQueryParams(this.queryParams)
    }
  }
}
</script>
