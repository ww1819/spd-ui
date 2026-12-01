<template>
  <div class="app-container list-page gzOrder-goodsApply-page" :class="{ 'is-modal-open': open }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.goodsNo"
              placeholder="退货单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" includeWarehouseType="高值" placeholder="仓库"/>
            </div>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <el-radio-group v-model="queryParams.timeField" size="small" class="apply-date-type-group">
                <el-radio-button label="createTime">制单日期</el-radio-button>
                <el-radio-button label="auditDate">审核日期</el-radio-button>
              </el-radio-group>
              <el-date-picker
                v-model="queryParams.beginDate"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item class="query-item-inline query-item-status">
              <el-select v-model="queryParams.goodsStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
                <el-option v-for="dict in dict.type.biz_status"
                           :key="dict.value"
                           :label="dict.label"
                           :value="dict.value"
                           v-if="dict.value != 1"
                />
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
          icon="el-icon-plus"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['gzOrder:goodsApply:add']"
        >新增</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['gzOrder:goodsApply:export']"
        >导出</el-button>
        <el-button
          type="primary"
          size="small"
          icon="el-icon-check"
          class="spd-btn spd-btn--primary"
          :loading="auditSubmitting"
          :disabled="single || submitBusy"
          @click="handleAudit"
          v-hasPermi="['gzOrder:goodsApply:audit']"
        >审核</el-button>
        <el-button
          type="info"
          size="small"
          icon="el-icon-printer"
          class="spd-btn"
          :disabled="multiple"
          @click="handleBatchPrint"
        >批量打印</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="goodsList"
              class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              :header-cell-class-name="gzGoodsApplyHeaderCellClassName"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleMainRowDblclick"
              :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
      <el-table-column label="序号" align="center" prop="index" show-overflow-tooltip resizable />
      <el-table-column label="退货单号" align="center" prop="goodsNo" width="180" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.goodsNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="供应商" align="center" prop="supplier.name" width="180" show-overflow-tooltip resizable sortable label-class-name="list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'supplier.name')" />
      <el-table-column label="仓库" align="center" prop="warehouse.name" width="200" show-overflow-tooltip resizable sortable label-class-name="list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'warehouse.name')" />
      <el-table-column label="总金额" align="center" prop="totalAmt" width="150" show-overflow-tooltip resizable sortable label-class-name="list-th-accent" :sort-method="sortByTotalAmt">
        <template slot-scope="scope">
          <span>{{ formatTotalAmt(scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="制单人" align="center" width="130" min-width="120" show-overflow-tooltip resizable sortable :sort-method="sortByCreatorName" class-name="plan-creator-col" header-cell-class-name="plan-creator-col">
        <template slot-scope="scope">
          <span>{{ getCreatorName(scope.row) || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="制单时间" align="center" prop="goodsDate" width="180" show-overflow-tooltip resizable sortable :sort-method="sortByGoodsDate">
        <template slot-scope="scope">
          <span>{{ formatDisplayDateTime(scope.row.goodsDate, scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="goodsStatus" width="120" min-width="120" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.biz_status" :value="scope.row.goodsStatus"/>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" width="120" show-overflow-tooltip resizable sortable :sort-method="sortByAuditorName">
        <template slot-scope="scope">
          <span>{{ scope.row.auditBy || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="审核时间" align="center" prop="auditDate" width="180" show-overflow-tooltip resizable sortable :sort-method="sortByAuditDate">
        <template slot-scope="scope">
          <span>{{ scope.row.auditDate ? formatDisplayDateTime(scope.row.auditDate) : '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip resizable sortable />
      <el-table-column label="操作" align="center" class-name="apply-action-col small-padding fixed-width" width="200">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-printer"
              @click="handlePrint(scope.row,true)"
              v-if="scope.row.goodsStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >打印</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['gzOrder:goodsApply:edit']"
              v-if="scope.row.goodsStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['gzOrder:goodsApply:remove']"
              v-if="scope.row.goodsStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div
      class="apply-pagination-wrap apply-pager-bar"
      ref="paginationWrap"
      style="padding: 8px 14px; margin: 0; box-sizing: border-box;"
    >
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>
        <span class="summary-text">总金额: </span>
        <span class="summary-amt">{{ listTotalAmtFormatted }}</span>
        <span class="summary-text">，当前页金额: </span>
        <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        :pager-count="7"
        @pagination="handlePagination"
      />
    </div>
    </div>

    <!-- 添加或修改高值退货对话框 -->
    <!-- 方案 A：常驻挂载 + v-show，关窗先藏再异步 reset -->
    <GzGoodsApplyEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />

    <!-- 3、使用组件 -->
    <SelectGzDepotInventory
      v-if="DialogComponentShow"
      :DialogComponentShow="DialogComponentShow"
      :warehouseValue="warehouseValue"
      :supplierValue="supplierValue"
      @closeDialog="closeDialog"
      @selectData="selectData"
    ></SelectGzDepotInventory>

    <GzGoodsApplyRefAccDialog v-if="refAccThOpen" />
    <GzGoodsApplyRefRsDialog v-if="refRsThOpen" />
    <GzGoodsApplySupplierDialog v-if="refSupplierPickOpen" />

    <!-- 隐藏的打印组件（用于直接打印，不显示对话框） -->
    <div v-show="false">
      <gz-order-print v-if="printRowData" :row="printRowData" :orientation="printOrientation || 'landscape'" :printType="'refund'" ref="receiptOrderPrintRefAuto"></gz-order-print>
    </div>
  </div>
</template>

<script>
import { listGoods, getGoods, delGoods, addGoods, updateGoods, auditGoods } from "@/api/gz/goods";
import { assertBillHasActiveEntriesForAudit } from '@/utils/billEntryValidate';
import { listDepotInventory } from "@/api/gz/depotInventory";
import { listAuditedAcceptance, listAcceptanceDepotLines, listAuditedRefundStock, listRefundStockLinesForTh } from "@/api/gz/refDoc";
import { parseTime } from "@/utils/ruoyi";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import SelectGzDepotInventory from '@/components/SelectModel/SelectGzDepotInventory';
import gzOrderPrint from "@/views/gzOrder/audit/gzOrderPrint";
import { listUserAll } from "@/api/system/user";
import RMBConverter from "@/utils/tools";
import submitGuardMixin from '@/mixins/submitGuardMixin'

export default {
  // 须与后端菜单 path「goodsApply」生成的路由 name「GoodsApply」一致，否则 keep-alive 不缓存，切页后查询条件丢失
  name: "GoodsApply",
  dicts: ['biz_status','bill_type'],
  mixins: [submitGuardMixin],
  components: {
    SelectWarehouse,
    SelectGzDepotInventory,
    gzOrderPrint,
    GzGoodsApplyEditDialog: () => import('./components/GzGoodsApplyEditDialog'),
    GzGoodsApplyRefAccDialog: () => import('./components/GzGoodsApplyRefAccDialog'),
    GzGoodsApplyRefRsDialog: () => import('./components/GzGoodsApplyRefRsDialog'),
    GzGoodsApplySupplierDialog: () => import('./components/GzGoodsApplySupplierDialog')
  },
  data() {
    return {
      // 遮罩层
      loading: false, // A2：延后拉数前勿卡住转圈
      DialogComponentShow: false,
      warehouseValue: "",
      supplierValue: "",
      isShow: true,
      // 打印数据（用于隐藏的打印组件）
      printRowData: null,
      // 打印方向，默认横向
      printOrientation: 'landscape',
      // 选中数组
      ids: [],
      // 子表选中数据
      checkedGzRefundGoodsEntry: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      mainTableHeight: 400,
      selectedRowMap: {},
      mainListSelectionTick: 0,
      _lastSidebarNavTick: null,
      refAccThOpen: false,
      refAccThTabStatus: '0',

      refAccThList: [],
      refAccThLoading: false,
      refPickAccOrderId: null,
      refPickAccOrderNo: null,
      refRsThOpen: false,
      refRsThList: [],
      refRsThLoading: false,
      refPickRs: null,
      refSupplierPickOpen: false,
      refPendingSupplierId: null,
      // 总条数
      total: 0,
      totalInfo: { totalAmt: 0 },
      // 高值退货表格数据
      goodsList: [],
      // 高值退货明细表格数据
      gzRefundGoodsEntryList: [],
      scanCodeInput: '',
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      //是否显示
      action: true,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        goodsNo: null,
        supplerId: null,
        goodsDate: null,
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
        timeField: "createTime",
        warehouseId: null,
        goodsStatus: null,
        goodsType: null,
        auditDate: null,
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        warehouseId: [
          { required: true, message: "请选择仓库", trigger: "change" }
        ],
        supplerId: [
          { required: true, message: "请选择供应商", trigger: "change" }
        ],
      },
      dialogSavedSnapshot: '',
      userOptions: [],
      detailSelectedRowMap: {},
      detailSelectionTick: 0,
      detailSummaryTick: 0
    };
  },
  computed: {
    listTotalAmtFormatted() {
      const v = this.totalInfo && this.totalInfo.totalAmt != null ? this.totalInfo.totalAmt : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    pageTotalAmtFormatted() {
      const list = this.goodsList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmt != null ? row.totalAmt : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    warehouseSupplierLocked() {
      return this.gzRefundGoodsEntryList && this.gzRefundGoodsEntryList.length > 0;
    },
    isHeaderSupplierReadonly() {
      return !this.action || this.warehouseSupplierLocked;
    },
    supplierHeaderDisplayName() {
      if (this.form.supplier && this.form.supplier.name) {
        return this.form.supplier.name;
      }
      const entries = this.gzRefundGoodsEntryList || [];
      const entryWithName = entries.find(item => item && item.supplierName);
      if (entryWithName && entryWithName.supplierName) {
        return entryWithName.supplierName;
      }
      for (let i = 0; i < entries.length; i++) {
        const material = entries[i] && entries[i].material;
        if (material && material.supplier && material.supplier.name) {
          return material.supplier.name;
        }
      }
      return '';
    },
    scanThDisabled() {
      return !this.form.warehouseId || !this.form.supplerId;
    },
    /** 与到货验收弹窗明细表高度一致 */
    detailTableHeight() {
      return 'max(240px, calc(100vh - 384px))';
    },
    isAuditedForm() {
      const status = this.form && this.form.goodsStatus;
      return status === '2' || status === 2;
    },
    hasDialogUnsavedChanges() {
      if (!this.open || !this.action) return false;
      if (!this.dialogSavedSnapshot) return true;
      return this.buildDialogSnapshot() !== this.dialogSavedSnapshot;
    }
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    goodsList() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    'queryParams.pageSize'() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    '$store.state.app.sidebarNavTick'(nav) {
      this.handleSidebarNavTick(nav);
    },
    open(val) {
      if (val) {
        this.$nextTick(() => this.refreshDetailSummary());
      }
    },
    gzRefundGoodsEntryList: {
      deep: true,
      handler() {
        this.refreshDetailSummary();
      }
    }
  },
  created() {
    this.loadUserOptions();
  },
  mounted() {
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    // A2：先画壳再拉列表
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList();
          this.prefetchEditDialog();
      });
    });
  },
  activated() {
    // keep-alive 切回：仅重算表格高度，不重新拉数，保留查询条件与列表
    this.scheduleApplyLayoutRefresh();
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/GzGoodsApplyEditDialog').catch(() => {});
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

    onApplyWindowResize() {
      this.updateMainTableHeight();
    },
    scheduleApplyLayoutRefresh() {
      this.$nextTick(() => {
        this.updateMainTableHeight();
        requestAnimationFrame(() => this.updateMainTableHeight());
      });
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      // 与到货验收一致：勿再 +8，按翻页真实高度铺满，滑动条贴底栏
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) table.doLayout();
        this.$nextTick(() => {
          this.syncApplyTableSticky();
          requestAnimationFrame(() => this.syncApplyTableSticky());
        });
      });
    },
    syncApplyTableSticky() {
      const table = this.$refs.applyMainTable;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector('.el-table__body-wrapper');
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty('--apply-v-scrollbar', `${sw}px`);
    },
    normalizeRoutePath(path) {
      if (!path) return '';
      const normalized = String(path).replace(/\\/g, '/');
      if (normalized.length > 1 && normalized.endsWith('/')) return normalized.slice(0, -1);
      return normalized;
    },
    isCurrentPagePath(navPath) {
      return this.normalizeRoutePath(navPath) === this.normalizeRoutePath(this.$route.path);
    },
    handleSidebarNavTick(nav) {
      if (!nav || !this.isCurrentPagePath(nav.path)) return;
      if (nav.tick === this._lastSidebarNavTick) return;
      this._lastSidebarNavTick = nav.tick;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : '';
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table || !this.goodsList || !this.goodsList.length) return;
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length) return;
      this.goodsList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) table.toggleRowSelection(row, true);
      });
    },
    gzGoodsApplyHeaderCellClassName({ column }) {
      const accentLabels = ['仓库', '供应商', '总金额'];
      return column && accentLabels.indexOf(column.label) !== -1 ? 'list-th-accent' : '';
    },
    applyMainRowClassName({ row, rowIndex }) {
      void this.mainListSelectionTick;
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) return 'apply-row-selected';
      return '';
    },
    sortByNested(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return '';
        const keys = path.split('.');
        let v = obj;
        for (const k of keys) v = v && v[k];
        return v != null ? String(v) : '';
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    sortByCreatorName(a, b) {
      const va = (a && a.createBy) || '';
      const vb = (b && b.createBy) || '';
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    sortByAuditorName(a, b) {
      const va = (a && a.auditBy) || '';
      const vb = (b && b.auditBy) || '';
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    sortByGoodsDate(a, b) {
      const pick = (row) => row && (row.goodsDate || row.createTime) || '';
      const va = pick(a);
      const vb = pick(b);
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    sortByAuditDate(a, b) {
      const va = (a && a.auditDate) || '';
      const vb = (b && b.auditDate) || '';
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    sortByTotalAmt(a, b) {
      const va = parseFloat(a && a.totalAmt);
      const vb = parseFloat(b && b.totalAmt);
      return (Number.isFinite(va) ? va : 0) - (Number.isFinite(vb) ? vb : 0);
    },
    handlePagination({ page, limit } = {}) {
      if (page != null) {
        this.queryParams.pageNum = page;
      }
      if (limit != null) {
        this.queryParams.pageSize = limit;
      }
      this.getList();
    },
    formatTotalAmt(row) {
      if (row.totalAmt != null && row.totalAmt !== undefined) {
        return this.formatAmount(row.totalAmt);
      }
      if (row.gzRefundGoodsEntryList && row.gzRefundGoodsEntryList.length > 0) {
        const total = row.gzRefundGoodsEntryList.reduce((sum, entry) => {
          return sum + (parseFloat(entry.amt) || 0);
        }, 0);
        return this.formatAmount(total);
      }
      return '0.00';
    },
    getStatDate() {
      const myDate = new Date();
      myDate.setDate(myDate.getDate() - 5);
      const year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? '0' + month : month;
      let day = myDate.getDate();
      day = day < 10 ? '0' + day : day;
      return `${year}-${month}-${day} 00:00:00`;
    },
    getEndDate() {
      const myDate = new Date();
      const year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? '0' + month : month;
      let day = myDate.getDate();
      day = day < 10 ? '0' + day : day;
      return `${year}-${month}-${day} 23:59:59`;
    },
    buildDialogSnapshot() {
      const form = this.form || {};
      return JSON.stringify({
        id: form.id || null,
        goodsNo: form.goodsNo || null,
        goodsDate: form.goodsDate || null,
        warehouseId: form.warehouseId || null,
        supplerId: form.supplerId || null,
        goodsStatus: form.goodsStatus || null,
        goodsType: form.goodsType || null,
        remark: form.remark || null,
        list: (this.gzRefundGoodsEntryList || []).map(item => ({
          id: item.id || null,
          materialId: item.materialId || null,
          qty: item.qty || null,
          remark: item.remark || null
        }))
      });
    },
    markDialogSnapshotSaved() {
      this.dialogSavedSnapshot = this.buildDialogSnapshot();
    },
    loadUserOptions() {
      return listUserAll().then(response => {
        this.userOptions = response || [];
      }).catch(() => {
        this.userOptions = [];
      });
    },
    resolveSysUserDisplayName(rawKey) {
      if (rawKey == null || String(rawKey).trim() === '') {
        return '';
      }
      const key = String(rawKey).trim();
      const list = this.userOptions || [];
      const isNumericId = /^\d+$/.test(key);
      let user = null;
      if (isNumericId) {
        user = list.find(u => String(u.userId) === key || u.userId == key);
      }
      if (!user) {
        user = list.find(u =>
          String(u.userName) === key ||
          (u.nickName != null && String(u.nickName) === key)
        );
      }
      if (user) {
        return user.nickName || user.userName || key;
      }
      return key;
    },
    getCreatorName(row) {
      if (!row) return '';
      if (row.creater && (row.creater.nickName || row.creater.userName)) {
        return row.creater.nickName || row.creater.userName;
      }
      if (!row.createBy) return '';
      return this.resolveSysUserDisplayName(row.createBy);
    },
    normalizeHeaderDisplayFields(fallbackRow, listRow) {
      const row = fallbackRow || {};
      const fromList = listRow || {};
      if (this.form.supplerId == null && row.supplerId != null) {
        this.form.supplerId = row.supplerId;
      }
      if (this.form.supplerId == null && fromList.supplerId != null) {
        this.form.supplerId = fromList.supplerId;
      }
      if (!this.form.supplier || !this.form.supplier.name) {
        const supplierSource = fromList.supplier || row.supplier;
        if (supplierSource && supplierSource.name) {
          this.$set(this.form, 'supplier', { ...supplierSource });
        }
      }
      const currentWarehouseId = this.form.warehouseId || row.warehouseId || (row.warehouse && row.warehouse.id);
      if (currentWarehouseId) {
        this.form.warehouseId = String(currentWarehouseId);
      }
      const creatorName = this.getCreatorName(this.form);
      this.$set(this.form, 'creatorName', creatorName || (this.form.createBy != null && String(this.form.createBy).trim() !== '' ? String(this.form.createBy) : '--'));
      if (this.form.remark === '备注') {
        this.form.remark = '';
      }
      if (this.form.goodsStatus != null && this.form.goodsStatus !== '') {
        this.form.goodsStatus = String(this.form.goodsStatus);
      }
    },
    mapEntryData(responseData) {
      this.gzRefundGoodsEntryList = responseData.gzRefundGoodsEntryList || [];
      const materialMap = {};
      if (responseData.materialList && responseData.materialList.length > 0) {
        responseData.materialList.forEach(material => {
          if (material && material.id) {
            materialMap[material.id] = material;
          }
        });
      }
      this.gzRefundGoodsEntryList.forEach(entry => {
        let material = entry.material;
        if (!material && entry.materialId && materialMap[entry.materialId]) {
          material = materialMap[entry.materialId];
        }
        if (material) {
          entry.material = material;
          if (!entry.unit && material.fdUnit) {
            entry.unit = material.fdUnit;
          }
          if (!entry.materialName && material.name) entry.materialName = material.name;
          if (!entry.materialCode && material.code) entry.materialCode = material.code;
          if (!entry.speci && material.speci) entry.speci = material.speci;
          if (!entry.model && material.model) entry.model = material.model;
          if (!entry.factoryName && material.fdFactory && material.fdFactory.factoryName) {
            entry.factoryName = material.fdFactory.factoryName;
          }
        }
      });
    },
    getSummariesWithRefresh(param) {
      void this.detailSummaryTick;
      return this.getSummaries(param);
    },
    refreshDetailSummary() {
      this.detailSummaryTick++;
      this.$nextTick(() => {
        const t = this.$refs.gzRefundGoodsEntry;
        if (t && typeof t.doLayout === 'function') {
          t.doLayout();
        }
      });
    },
    /** 明细合计（与到货验收弹窗表尾一致） */
    getSummaries(param) {
      const { columns, data } = param;
      const sums = columns.map(() => '');
      let summaryLabelPlaced = false;
      const sumNum = (prop) => {
        let t = 0;
        data.forEach(item => {
          const v = item[prop];
          if (v != null && v !== '' && !isNaN(v)) {
            t += parseFloat(v);
          }
        });
        return t;
      };
      columns.forEach((column, index) => {
        if (column.type === 'selection') {
          sums[index] = '';
          return;
        }
        const prop = column.property;
        if (!summaryLabelPlaced && (prop === 'index' || column.label === '序号')) {
          sums[index] = '合计';
          summaryLabelPlaced = true;
          return;
        }
        if (!prop) {
          return;
        }
        if (prop === 'qty') {
          const total = sumNum('qty');
          sums[index] = Number.isInteger(total) ? String(total) : total.toFixed(2);
          return;
        }
        if (prop === 'price') {
          sums[index] = this.formatPrice(sumNum('price'));
          return;
        }
        if (prop === 'amt') {
          sums[index] = '￥' + this.formatAmount(sumNum('amt'));
          return;
        }
        sums[index] = '';
      });
      return sums;
    },
    onScanDepotInHospitalCode() {
      if (!this.action) {
        return;
      }
      if (!this.form.warehouseId || !this.form.supplerId) {
        this.$message.warning("请先选择仓库和供应商");
        return;
      }
      const raw = (this.scanCodeInput || "").trim();
      if (!raw) {
        return;
      }
      listDepotInventory({
        pageNum: 1,
        pageSize: 30,
        inHospitalCode: raw,
        warehouseId: this.form.warehouseId,
        supplierId: this.form.supplerId,
      }).then((res) => {
        const rows = res.rows || [];
        const hit = rows.find((r) => r && r.inHospitalCode && String(r.inHospitalCode).trim() === raw);
        if (!hit) {
          this.$message.warning("当前仓库/供应商下无该院内码可用备货");
          return;
        }
        if (this.gzRefundGoodsEntryList.some((e) => e && e.inHospitalCode && String(e.inHospitalCode).trim() === raw)) {
          this.$message.warning("明细中已存在该院内码");
          this.scanCodeInput = "";
          return;
        }
        const qty = hit.qty != null && parseFloat(hit.qty) > 0 ? String(hit.qty) : "1";
        const price = hit.unitPrice != null ? hit.unitPrice : "";
        const obj = {
          materialId: hit.materialId,
          materialName: (hit.material && hit.material.name) || "",
          speci: (hit.material && hit.material.speci) || "",
          model: (hit.material && hit.material.model) || "",
          qty,
          price,
          amt: qty && price ? this.calcLineAmt(qty, price) : "",
          batchNo: hit.batchNo || "",
          batchNumber: hit.materialNo || "",
          beginTime: hit.materialDate || "",
          endTime: hit.endTime || "",
          inHospitalCode: raw,
          masterBarcode: hit.masterBarcode || "",
          secondaryBarcode: hit.secondaryBarcode || "",
          supplierId: this.form.supplerId || hit.supplierId || null,
          supplierName: (hit.material && hit.material.supplier && hit.material.supplier.name) || "",
          remark: "",
        };
        this.gzRefundGoodsEntryList.push(obj);
        this.scanCodeInput = "";
        this.$message.success("已添加院内码 " + raw);
      }).catch(() => {});
    },
    /** 查询高值退货列表 */
    getList() {
      this.loading = true;
      const params = {
        ...this.normalizeQueryDateTime(this.queryParams)
      };
      if (params.goodsNo && !params.goodsNo.startsWith('GZTH-')) {
        params.goodsNo = 'GZTH-' + params.goodsNo;
      }
      listGoods(params).then(response => {
        this.goodsList = response.rows || [];
        this.total = response.total || 0;
        const ti = response.totalInfo || {};
        const raw = ti.totalAmt != null ? ti.totalAmt : 0;
        const amt = Number(raw);
        this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 };
        this.loading = false;
        if ((!Number.isFinite(amt) || amt === 0) && this.total > 0) {
          this.fillListTotalAmtFallback(params);
        }
        this.$nextTick(() => {
          this.restoreMainPageSelection();
          this.scheduleApplyLayoutRefresh();
        });
      }).catch((error) => {
        console.error('查询失败:', error);
        this.goodsList = [];
        this.total = 0;
        this.totalInfo = { totalAmt: 0 };
        this.loading = false;
        this.scheduleApplyLayoutRefresh();
        this.$modal.msgError('查询失败：' + (error.message || '未知错误'));
      });
    },
    fillListTotalAmtFallback(queryParams) {
      const pageSize = Math.min(Number(this.total) || 0, 5000);
      if (pageSize <= 0) return;
      listGoods({ ...queryParams, pageNum: 1, pageSize }).then(res => {
        const rows = (res && res.rows) || [];
        const sum = rows.reduce((acc, row) => acc + Number(row && row.totalAmt != null ? row.totalAmt : 0), 0);
        if (Number.isFinite(sum) && sum !== 0) {
          this.totalInfo = { totalAmt: sum };
        }
      }).catch(() => {});
    },
    checkMaterialBtn() {
      if(!this.form.warehouseId) {
        this.$message({ message: '请选择仓库', type: 'warning' })
        return
      }

      if(!this.form.supplerId) {
        this.$message({ message: '请选择供应商', type: 'warning' })
        return
      }

      //打开“弹窗组件”
      this.DialogComponentShow = true
      this.warehouseValue = this.form.warehouseId;
      this.supplierValue = this.form.supplerId;
    },
    closeDialog() {
      //关闭“弹窗组件”
      this.DialogComponentShow = false
    },
    selectData(val) {
      //监听"弹窗组件"返回的数据
      this.selectRow = val;

      this.selectRow.forEach((item, index) => {
        let obj = {};
        obj.materialId = item.materialId || (item.material && item.material.id);
        obj.material = item.material; // 保存完整的material对象
        obj.materialName = (item.material && item.material.name) || item.materialName || "";
        obj.materialCode = (item.material && item.material.code) || item.materialCode || "";
        obj.speci = (item.material && item.material.speci) || item.speci || "";
        obj.model = (item.material && item.material.model) || item.model || "";
        obj.unitName = (item.material && item.material.fdUnit && item.material.fdUnit.unitName) || item.unitName || "";
        obj.qty = item.qty || "";
        obj.price = item.unitPrice || item.price || "";
        obj.amt = item.amt || (obj.qty && obj.price ? this.calcLineAmt(obj.qty, obj.price) : "");
        obj.batchNo = item.batchNo || "";
        obj.batchNumber = item.materialNo || item.batchNumber || "";
        obj.beginTime = item.materialDate || item.beginTime || "";
        obj.endTime = item.endTime || "";
        obj.inHospitalCode = item.inHospitalCode || "";
        obj.udiNo = (item.material && item.material.udiNo) || item.udiNo || item.masterBarcode || "";
        obj.factoryName = (item.material && item.material.fdFactory && item.material.fdFactory.factoryName) || item.factoryName || "";
        obj.certificateNo = (item.material && item.material.fdCertificate && item.material.fdCertificate.certificateNo) || item.certificateNo || "";
        obj.certificateExpiryDate = (item.material && item.material.fdCertificate && item.material.fdCertificate.expiryDate) || item.certificateExpiryDate || "";
        obj.remark = "";
        obj.supplierId = this.form.supplerId || item.supplierId || (item.supplier && item.supplier.id) || (item.material && item.material.supplier && item.material.supplier.id) || null;

        this.gzRefundGoodsEntryList.push(obj);
      });

    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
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

    // 取消按钮：v-show 瞬时隐藏，再异步清空
    cancel() {
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        goodsNo: null,
        supplerId: null,
        goodsDate: null,
        warehouseId: null,
        goodsStatus: null,
        goodsType: null,
        delFlag: null,
        auditDate: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        remark: null
      };
      this.gzRefundGoodsEntryList = [];
      this.scanCodeInput = "";
      this.dialogSavedSnapshot = '';
      this.detailSelectedRowMap = {};
      this.detailSelectionTick = 0;
      this.detailSummaryTick = 0;
      this.resetForm("form");
    },
    //数量改变事件
    qtyChange(row){
      let totalAmt = 0;
      if(row.qty && row.price){
        totalAmt = row.qty * row.price;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
    },
    //价格改变事件
    priceChange(row){
      let totalAmt = 0;
      if(row.qty && row.price){
        totalAmt = row.qty * row.price;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.goodsNo = null;
      this.queryParams.warehouseId = null;
      this.queryParams.beginDate = this.getStatDate();
      this.queryParams.endDate = this.getEndDate();
      this.queryParams.timeField = 'createTime';
      this.queryParams.goodsStatus = null;
      this.handleQuery();
    },
    normalizeQueryDateTime(query) {
      const params = { ...query };
      params.timeField = params.timeField || "createTime";
      params.beginDate = this.normalizeDateTimeValue(params.beginDate, false);
      params.endDate = this.normalizeDateTimeValue(params.endDate, true);
      return params;
    },
    normalizeDateTimeValue(value, isEnd) {
      if (!value) return value;
      if (typeof value !== "string") return value;
      const trimVal = value.trim();
      if (!trimVal) return trimVal;
      if (trimVal.length === 10 && trimVal.indexOf(" ") === -1) {
        return `${trimVal} ${isEnd ? "23:59:59" : "00:00:00"}`;
      }
      return trimVal;
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      const pageKeys = (this.goodsList || []).map((row) => this.getApplyMainRowKey(row)).filter(Boolean);
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) this.$delete(this.selectedRowMap, key);
      });
      (selection || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key) this.$set(this.selectedRowMap, key, row);
      });
      const ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
      this.ids = ids;
      this.single = ids.length !== 1;
      this.multiple = !ids.length;
      this.mainListSelectionTick += 1;
    },
    /** 双击行切换勾选（操作列/单号列除外） */
    handleMainRowDblclick(row, column) {
      if (!row) return;
      if (column && (column.type === 'selection' || column.label === '操作' || column.property === 'goodsNo')) {
        return;
      }
      const table = this.$refs.applyMainTable;
      if (!table) return;
      const key = this.getApplyMainRowKey(row);
      const selected = !!(key && this.selectedRowMap && this.selectedRowMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    /** 查看按钮操作 */
    handleView(row){
      const id = row.id;
      getGoods(id).then(response => {
        const openDialog = () => {
          this.form = response.data;
          this.mapEntryData(response.data);
          this.showEditDialog();
          this.action = false;
          if (this.form.goodsType == null) {
            this.form.goodsType = '301';
          }
          this.normalizeHeaderDisplayFields(response.data, row);
          this.title = "查看高值退货";
          this.markDialogSnapshotSaved();
        };
        if ((this.userOptions || []).length) {
          openDialog();
        } else {
          this.loadUserOptions().finally(openDialog);
        }
      });
    },
    openRefAcceptanceTh() {
      if (!this.form.warehouseId || !this.form.supplerId) {
        this.$message.warning('请先选择仓库与供应商');
        return;
      }
      if (this.gzRefundGoodsEntryList && this.gzRefundGoodsEntryList.length > 0) {
        this.$message.warning('已有明细时请先清空再引用');
        return;
      }
      this.refPickAccOrderId = null;
      this.refPickAccOrderNo = null;
      this.refAccThTabStatus = '0';
      this.refAccThOpen = true;
      this.loadRefAccThList();
    },
    loadRefAccThList() {
      this.refAccThLoading = true;
      const q = { pageNum: 1, pageSize: 100 };
      if (this.form.warehouseId) {
        q.refWarehouseId = this.form.warehouseId;
      }
      if (this.refAccThTabStatus !== 'all') {
        q.thRefStatus = parseInt(this.refAccThTabStatus, 10);
      }
      listAuditedAcceptance(q).then(res => {
        this.refAccThList = res.data || res.rows || [];
        this.refAccThLoading = false;
      }).catch(() => { this.refAccThLoading = false; });
    },
    confirmRefAcceptanceTh() {
      if (this.refAccThTabStatus === '2') {
        this.$message.warning('当前页签仅供查阅，不能带入');
        return;
      }
      if (!this.refPickAccOrderId) {
        this.$message.warning('请选择验收单');
        return;
      }
      listAcceptanceDepotLines(this.refPickAccOrderId, this.form.warehouseId).then(res => {
        let rows = res.data || [];
        rows = rows.filter(r => r.supplierId && String(r.supplierId) === String(this.form.supplerId));
        if (!rows.length) {
          this.$message.warning('该验收单在当前仓库无与表头供应商一致的可用备货库存');
          return;
        }
        rows.forEach(r => this.gzRefundGoodsEntryList.push(this.mapDepotToThEntry(r)));
        this.refAccThOpen = false;
        this.$message.success('已带入 ' + rows.length + ' 条明细');
      });
    },
    mapDepotToThEntry(r) {
      const m = r.material || {};
      const qty = r.qty != null ? String(r.qty) : '1';
      const price = r.unitPrice != null ? r.unitPrice : '';
      let amt = r.amt;
      if (amt == null && price && qty) {
        amt = this.calcLineAmt(price, qty);
      }
      return {
        materialId: r.materialId,
        material: r.material,
        materialName: m.name || '',
        speci: m.speci || '',
        model: m.model || '',
        qty,
        price,
        amt,
        batchNo: r.batchNo,
        batchNumber: r.materialNo,
        beginTime: r.materialDate,
        endTime: r.endTime,
        inHospitalCode: r.inHospitalCode,
        masterBarcode: r.masterBarcode,
        secondaryBarcode: r.secondaryBarcode,
        supplierId: r.supplierId,
        refSrcAcceptanceId: String(r.orderId != null ? r.orderId : (this.refPickAccOrderId || '')),
        refSrcAcceptanceNo: r.orderNo || this.refPickAccOrderNo || '',
        refSrcOrderEntryId: r.orderEntryId != null ? String(r.orderEntryId) : '',
        refSrcBarcodeLineId: r.inhospitalcodeListId != null ? String(r.inhospitalcodeListId) : ''
      };
    },
    onRefRefundStockThRowChange(row) {
      if (row) this.refPickRs = row;
    },
    loadRefRsThList() {
      if (!this.form.warehouseId) return;
      this.refRsThLoading = true;
      listAuditedRefundStock({ warehouseId: this.form.warehouseId }).then(res => {
        this.refRsThList = res.data || res.rows || [];
        this.refRsThLoading = false;
      }).catch(() => { this.refRsThLoading = false; });
    },
    openRefRefundStockTh() {
      if (!this.form.warehouseId) {
        this.$message.warning('请先选择仓库');
        return;
      }
      if (this.gzRefundGoodsEntryList && this.gzRefundGoodsEntryList.length > 0) {
        this.$message.warning('已有明细时请先清空再引用');
        return;
      }
      this.refPickRs = null;
      this.refRsThOpen = true;
      this.loadRefRsThList();
    },
    confirmRefRefundStockTh() {
      const row = this.refPickRs;
      if (!row || !row.id) {
        this.$message.warning('请选择一条退库单');
        return;
      }
      if (row.warehouseId && String(row.warehouseId) !== String(this.form.warehouseId)) {
        this.$message.warning('退库仓库与表头仓库不一致');
        return;
      }
      if (this.form.supplerId) {
        this.applyRefRefundStockTh(this.form.supplerId);
        return;
      }
      this.refPendingSupplierId = null;
      this.refSupplierPickOpen = true;
    },
    confirmRefThSupplierPick() {
      if (this.refPendingSupplierId === null || this.refPendingSupplierId === undefined || this.refPendingSupplierId === '') {
        this.$message.warning('请选择供应商');
        return;
      }
      const supplierId = this.refPendingSupplierId;
      this.refSupplierPickOpen = false;
      this.applyRefRefundStockTh(supplierId);
    },
    applyRefRefundStockTh(supplierId) {
      const row = this.refPickRs || {};
      if (!row.id || !this.form.warehouseId || !supplierId) return;
      listRefundStockLinesForTh(row.id, this.form.warehouseId, supplierId, this.form.id || undefined).then(res => {
        const rows = res.data || [];
        if (!rows.length) {
          this.$message.warning('该退库单在当前仓库无与供应商一致的可退货库存');
          return;
        }
        if (!this.form.supplerId) {
          this.form.supplerId = supplierId;
        }
        rows.forEach(r => this.gzRefundGoodsEntryList.push(this.mapRefundStockToThEntry(r, row)));
        this.refRsThOpen = false;
        this.$message.success('已带入 ' + rows.length + ' 条明细');
      });
    },
    mapRefundStockToThEntry(r, bill) {
      const m = r.material || {};
      const qty = r.qty != null ? String(r.qty) : '1';
      const price = r.price != null ? r.price : '';
      let amt = r.amt;
      if (amt == null && price && qty) {
        amt = this.calcLineAmt(price, qty);
      }
      const srcBill = bill || this.refPickRs || {};
      return {
        materialId: r.materialId,
        material: r.material,
        materialName: m.name || r.materialName || '',
        materialCode: m.code || '',
        speci: m.speci || r.speci || '',
        model: m.model || r.model || '',
        qty,
        price,
        amt,
        batchNo: r.batchNo,
        batchNumber: r.batchNumber,
        beginTime: r.beginTime,
        endTime: r.endTime,
        inHospitalCode: r.inHospitalCode,
        masterBarcode: r.masterBarcode,
        secondaryBarcode: r.secondaryBarcode,
        supplierId: r.supplierId,
        supplierName: r.supplierName || (m.supplier && m.supplier.name) || '',
        factoryName: (m.fdFactory && m.fdFactory.factoryName) || r.factoryName || '',
        refSrcRefundStockId: String(srcBill.id != null ? srcBill.id : (r.parenId || '')),
        refSrcRefundStockNo: srcBill.goodsNo || '',
        refSrcRefundStockEntryId: r.id != null ? String(r.id) : ''
      };
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.showEditDialog();
      this.title = "添加高值退货";
      this.form.goodsStatus = '1';
      this.form.goodsType = '301';
      //操作人
      var userName = this.$store.state.user.name;
      this.form.createBy = userName;
      this.form.goodsDate = this.getBillDate();
      this.action = true;
      this.normalizeHeaderDisplayFields();
      this.dialogSavedSnapshot = '';
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getGoods(id).then(response => {
        this.form = response.data;
        this.mapEntryData(response.data);
        this.showEditDialog();
        this.title = "修改高值退货";
        if (this.form.goodsType == null) {
          this.form.goodsType = '301';
        }
        this.normalizeHeaderDisplayFields(response.data, row);
        this.action = true;
        this.markDialogSnapshotSaved();
      });
    },
    /** 提交按钮 */
    submitForm() {
      if (this.submitBusy) {
        return;
      }
      this.$refs["form"].validate(valid => {
        if (valid) {
          this.form.gzRefundGoodsEntryList = this.gzRefundGoodsEntryList.map(item => ({
            ...item,
            supplierId: this.form.supplerId || item.supplierId || null,
            warehouseId: this.form.warehouseId || item.warehouseId || null,
            billNo: this.form.goodsNo || item.billNo || null
          }));
          if (this.form.id != null) {
            this.runSaveSubmit(() =>
              updateGoods(this.form).then(response => {
                this.$modal.msgSuccess((response && response.msg) || "修改成功");
                const filteredCount = Number(response && response.data && response.data.dedupFilteredCount) || 0;
                if (filteredCount > 0) this.$message.warning(`后台已自动过滤 ${filteredCount} 条重复明细`);
                // 不关闭弹窗，刷新列表数据
                this.getList();
                // 重新获取最新数据以更新表单
                return getGoods(this.form.id).then(res => {
                  this.form = res.data;
                  this.mapEntryData(res.data);
                  this.normalizeHeaderDisplayFields(res.data);
                  this.markDialogSnapshotSaved();
                });
              })
            ).catch(() => {});
          } else {
            this.runSaveSubmit(() =>
              addGoods(this.form).then(response => {
                this.$modal.msgSuccess((response && response.msg) || "新增成功");
                const filteredCount = Number(response && response.data && response.data.dedupFilteredCount) || 0;
                if (filteredCount > 0) this.$message.warning(`后台已自动过滤 ${filteredCount} 条重复明细`);
                // 不关闭弹窗，刷新列表数据
                this.getList();
                // 如果是新增，保存后获取新创建的ID并更新表单
                if (response.data && response.data.id) {
                  return getGoods(response.data.id).then(res => {
                    this.form = res.data;
                    this.form.id = res.data.id;
                    this.mapEntryData(res.data);
                    this.normalizeHeaderDisplayFields(res.data);
                    this.title = "修改高值退货";
                    this.markDialogSnapshotSaved();
                  });
                }
              })
            ).catch(() => {});
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id || this.ids;
      this.$modal.confirm('是否确认删除高值退货编号为"' + ids + '"的数据项？').then(function() {
        return delGoods(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 审核按钮操作 */
    handleAudit() {
      if (this.submitBusy) {
        return;
      }
      const id = this.ids.length > 0 ? this.ids[0] : null;
      if (!id) {
        this.$modal.msgError('请先选择要审核的数据');
        return;
      }
      getGoods(id).then(res => {
        if (!assertBillHasActiveEntriesForAudit(res.data.gzRefundGoodsEntryList, this, '高值退货')) {
          return;
        }
        this.$modal.confirm('确定要审核选中的数据项？').then(() => {
          return this.runAuditSubmit(() => auditGoods({id: id}));
        }).then(() => {
          this.getList();
          this.$modal.msgSuccess("审核成功");
        }).catch(() => {});
      }).catch(() => {});
    },
    handleBatchPrint() {
      const selected = this.goodsList.filter(item => this.ids.includes(item.id));
      const printable = selected.filter(item => item.goodsStatus === '2' || item.goodsStatus === 2);
      if (printable.length === 0) {
        this.$modal.msgWarning('请至少选择1条已审核单据');
        return;
      }
      this.$modal.confirm(`确定连续打印 ${printable.length} 条单据吗？`).then(async () => {
        for (let i = 0; i < printable.length; i++) {
          this.handlePrint(printable[i], true);
          if (i < printable.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 800));
          }
        }
        this.$modal.msgSuccess(`已触发连续打印，共 ${printable.length} 条`);
      }).catch(() => {});
    },
    handleDialogAudit() {
      if (this.submitBusy) {
        return;
      }
      if (!this.form.id) return this.$modal.msgWarning('请先保存单据后再审核');
      if (this.hasDialogUnsavedChanges) return this.$modal.msgWarning('当前有未保存修改，请先保存后再审核');
      if (this.isAuditedForm) return this.$modal.msgWarning('该单据已审核');
      if (!assertBillHasActiveEntriesForAudit(this.gzRefundGoodsEntryList, this, '高值退货')) {
        return;
      }
      this.$modal.confirm(`确定审核单据"${this.form.goodsNo || this.form.id}"吗？`).then(() => {
        return this.runAuditSubmit(() => auditGoods({ id: this.form.id }));
      }).then(() => {
        this.form.goodsStatus = 2;
        this.markDialogSnapshotSaved();
        this.getList();
        this.$modal.msgSuccess('审核成功');
      }).catch(() => {});
    },
    handleDialogPrint() {
      if (!this.form.id) return this.$modal.msgWarning('请先保存单据后再打印');
      if (this.hasDialogUnsavedChanges) return this.$modal.msgWarning('当前有未保存修改，请先保存后再打印');
      if (!this.isAuditedForm) return this.$modal.msgWarning('请先审核后再打印');
      this.handlePrint(this.form, true);
    },
    /** 打印按钮操作 */
    handlePrint(row, print){
      // 如果传入 print 参数为 true，直接执行打印
      if (print === true) {
        // 直接获取数据并触发打印
        this.getOrderDetail(row).then(res => {
          // 验证数据完整性
          if (!res || !res.detailList || res.detailList.length === 0) {
            this.$modal.msgWarning('打印数据不完整，请重试');
            return;
          }
          // 设置打印数据
          this.printRowData = res;
          // 设置默认方向为横向
          this.printOrientation = 'landscape';
          // 等待组件渲染后调用 start()
          this.$nextTick(() => {
            this.$nextTick(() => {
              if (this.$refs['receiptOrderPrintRefAuto']) {
                // start() 方法会直接触发浏览器打印对话框
                this.$refs['receiptOrderPrintRefAuto'].start();
              } else {
                this.$modal.msgError('打印组件未找到，请刷新页面重试');
              }
            });
          });
        }).catch(error => {
          this.$modal.msgError('获取打印数据失败：' + (error.message || '未知错误'));
        });
        return;
      }
    },
    //组装打印信息
    getOrderDetail(row) {
      //查询详情
      return getGoods(row.id).then(response => {
        const details = response.data.gzRefundGoodsEntryList
        const materiaDetails = response.data.materialList
        const map = {};

        (materiaDetails || []).forEach(it => {
          map[it.id] = it
        })

        let detailList = [], totalAmt = 0, totalQty = 0

        details && details.forEach(item => {
          totalAmt += item.amt
          totalQty += item.qty

          const prod = map[item.materialId]

          detailList.push({
            batchNumber: item.batchNumber || item.batchNo,
            amt: item.amt,
            qty: item.qty,
            price: item.price,
            materialCode: prod ? prod.code : '',
            materialName: prod ? prod.name : '',
            materialSpeci: prod ? prod.speci : '',
            periodDate: prod ? prod.periodDate : '',
            factoryName: prod && prod.fdFactory ? prod.fdFactory.factoryName : '',
            warehouseCategoryName: prod && prod.fdWarehouseCategory ? prod.fdWarehouseCategory.warehouseCategoryName : '',
          })

        })

        let totalAmtConverter = RMBConverter.numberToChinese(totalAmt);

        return {
          orderNo: row.goodsNo,
          supplierName: row.supplier ? row.supplier.name : '',
          warehouseName: row.warehouse ? row.warehouse.name : '',
          orderDate: row.goodsDate,
          auditDate: row.auditDate,
          totalAmt: totalAmt,
          totalQty: totalQty,
          totalAmtConverter: totalAmtConverter,
          detailList: detailList
        }
      })
    },
	/** 高值退货明细：序号 + 勾选高亮 */
    applyGoodsDetailRowClassName({ row, rowIndex }) {
      void this.detailSelectionTick;
      row.index = rowIndex + 1;
      if (this.detailSelectedRowMap && this.detailSelectedRowMap[rowIndex]) {
        return 'apply-row-selected';
      }
      return '';
    },
    /** @deprecated 保留兼容 */
    rowGzRefundGoodsEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    /** 计算总金额 */
    getTotalAmount() {
      let total = 0;
      if (this.gzRefundGoodsEntryList && this.gzRefundGoodsEntryList.length > 0) {
        this.gzRefundGoodsEntryList.forEach(item => {
          if (item.amt) {
            total += parseFloat(item.amt) || 0;
          }
        });
      }
      return this.formatAmount(total);
    },
    formatDisplayDateTime(primaryTime, fallbackTime) {
      const primary = parseTime(primaryTime, '{y}-{m}-{d} {h}:{i}:{s}');
      const fallback = parseTime(fallbackTime, '{y}-{m}-{d} {h}:{i}:{s}');
      const primaryZeroClock = primary && / 00:00:00$/.test(primary);
      const fallbackHasRealTime = fallback && !/ 00:00:00$/.test(fallback);
      if (primaryZeroClock && fallbackHasRealTime) {
        return fallback;
      }
      return primary || fallback || '--';
    },
    /** 高值退货明细添加按钮操作 */
    handleAddGzRefundGoodsEntry() {
      let obj = {};
      obj.materialId = "";
      obj.qty = "";
      obj.price = "";
      obj.amt = "";
      obj.batchNo = "";
      obj.batchNumber = "";
      obj.beginTime = "";
      obj.endTime = "";
      obj.remark = "";
      this.gzRefundGoodsEntryList.push(obj);
    },
    /** 高值退货明细删除按钮操作 */
    handleDeleteGzRefundGoodsEntry() {
      if (!this.checkedGzRefundGoodsEntry || this.checkedGzRefundGoodsEntry.length === 0) {
        this.$modal.msgError("请先选择要删除的高值退货明细数据");
      } else {
        const selectedRows = this.checkedGzRefundGoodsEntry;
        this.gzRefundGoodsEntryList = this.gzRefundGoodsEntryList.filter(item => !selectedRows.includes(item));
        this.checkedGzRefundGoodsEntry = [];
        this.detailSelectedRowMap = {};
        this.detailSelectionTick++;
        if (this.$refs.gzRefundGoodsEntry) {
          this.$refs.gzRefundGoodsEntry.clearSelection();
        }
        this.refreshDetailSummary();
      }
    },
    /** 复选框选中数据 */
    handleGzRefundGoodsEntrySelectionChange(selection) {
      this.checkedGzRefundGoodsEntry = selection;
      const pageIndices = (this.gzRefundGoodsEntryList || []).map((row, idx) => idx);
      pageIndices.forEach((idx) => {
        if (this.detailSelectedRowMap[idx]) {
          this.$delete(this.detailSelectedRowMap, idx);
        }
      });
      (selection || []).forEach((row) => {
        const idx = this.gzRefundGoodsEntryList.indexOf(row);
        if (idx >= 0) {
          this.$set(this.detailSelectedRowMap, idx, true);
        }
      });
      this.detailSelectionTick++;
    },
    /** 导出按钮操作 */
    handleExport() {
      const params = this.normalizeQueryDateTime(this.queryParams);
      if (params.goodsNo && !params.goodsNo.startsWith('GZTH-')) {
        params.goodsNo = 'GZTH-' + params.goodsNo;
      }
      this.download('gz/goods/export', {
        ...params
      }, `goods_${new Date().getTime()}.xlsx`)
    }
  }
};
</script>

<style scoped lang="scss">
/* 弹窗遮罩层 */
::v-deep .local-modal-mask{
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  min-height: 95vh;
  overflow-x: hidden;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-bottom: 16px;
  box-sizing: border-box;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  min-height: 40px;
  flex-shrink: 0;
}

::v-deep .modal-title{
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

::v-deep .close-btn{
  border: none;
  background: transparent;
}

::v-deep .close-btn:hover{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

/* 弹窗动画 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-zoom-enter-active,
.modal-zoom-leave-active {
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  transform-origin: center center;
}

.modal-zoom-enter {
  opacity: 0;
  transform: scale(0.3) translateY(-50px);
}

.modal-zoom-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* 弹窗内表单紧凑布局 */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .el-date-picker{
  width: auto;
  max-width: none;
}

/* 表头输入框高度：与到货验收一致，使用 list-page 标准 32px */
::v-deep .local-modal-content .modal-form-compact .el-input__inner{
  height: 32px !important;
  line-height: 32px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__icon{
  line-height: 32px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-select .el-input__inner{
  height: 32px !important;
  line-height: 32px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor.el-input{
  height: 32px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor .el-input__inner{
  height: 32px !important;
  line-height: 32px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 32px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 32px;
  height: 32px;
  font-size: 13px;
}

::v-deep .local-modal-content .form-fields-container:not(.apply-modal-query-panel){
  background: #fff;
  padding: 8px 16px 8px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 8px;
  border: 1px solid #EBEEF5;
  flex-shrink: 0;
}

/* 弹窗内三块区域：与到货验收一致 */
::v-deep .local-modal-content .apply-modal-query-panel,
::v-deep .local-modal-content .apply-modal-toolbar.list-toolbar,
::v-deep .local-modal-content .apply-modal-table-panel{
  margin-left: 0;
  margin-right: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-query-panel{
  margin-top: 0;
  margin-bottom: 0;
  flex-shrink: 0;
  padding: 12px 8px;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-row{
  margin-bottom: 8px;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-row:last-child{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row{
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 12px;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row > .el-col{
  width: auto !important;
  flex: 0 0 auto;
  max-width: none;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item{
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label{
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 32px;
  height: 32px;
  font-size: 13px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content{
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 32px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-date-editor,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-form-item__content > *{
  width: 140px !important;
  max-width: 140px !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-date-editor{
  width: 150px !important;
  max-width: 150px !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content{
  max-width: 162px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}

::v-deep .local-modal-content .apply-modal-toolbar{
  flex-shrink: 0;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

::v-deep .local-modal-content .apply-modal-detail-title{
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

::v-deep .local-modal-content .apply-modal-table-panel{
  margin-top: 0;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

::v-deep .local-modal-content .apply-modal-table-panel .table-wrapper{
  margin-top: 0;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-row-second .scan-barcode-input .el-input-group__prepend{
  padding: 0 8px;
}

/* 制单日期：保留校验时隐藏必填星号 */
::v-deep .form-fields-container .form-item-goods-date-no-star.is-required .el-form-item__label::before,
::v-deep .form-fields-container .form-item-goods-date-no-star.el-form-item--required .el-form-item__label::before,
::v-deep .form-fields-container .form-item-goods-date-no-star.is-required .el-form-item__label-wrap > .el-form-item__label::before {
  display: none !important;
  content: none !important;
}

::v-deep .local-modal-content .modal-detail-section{
  box-sizing: border-box;
  margin-top: 4px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

::v-deep .local-modal-content .modal-detail-section .detail-toolbar-row{
  margin-top: 0;
  margin-bottom: 0;
  padding-top: 12px;
  padding-bottom: 12px;
  box-sizing: border-box;
  flex-shrink: 0;
}

::v-deep .local-modal-content .modal-detail-section .table-wrapper{
  margin-top: 0;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

::v-deep .local-modal-content .el-form{
  flex: 1;
  overflow: visible;
  padding: 8px 0 8px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-table-panel .apply-detail-table{
  margin-bottom: 0 !important;
  box-shadow: none;
}

/* 产品名称/规格等可换行列：与产品编码、单位同一水平中线 */
::v-deep .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .cell {
  display: flex !important;
  align-items: center !important;
  line-height: normal !important;
  min-height: 28px !important;
  white-space: normal;
  word-break: break-word;
}

::v-deep .local-modal-content .modal-detail-section .el-table .detail-text-cell-2line{
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 20px;
  max-height: 40px;
  width: 100%;
  word-break: break-all;
}

/* 明细框表头：与到货验收 apply-detail-table 一致（冷静灰蓝） */
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.is-leaf {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table th .cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  padding-bottom: 0 !important;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper {
  background-color: #f1f5f9 !important;
  box-shadow: none !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table tbody td.el-table__cell {
  padding: 4px 0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table tbody td.el-table__cell > .cell {
  line-height: 28px !important;
  min-height: 28px !important;
  box-sizing: border-box;
}

::v-deep .local-modal-content {
  min-height: 95vh !important;
}

/* 按钮样式 */
.el-button--text {
  padding: 0 4px;
}

.el-button--text:hover {
  color: #409EFF;
}
</style>

<style>
/* 列表样式见 department-apply-list-align.scss；以下为弹窗页内特例 */
.app-container.gzOrder-goodsApply-page .apply-main-table th.plan-creator-col .cell,
.app-container.gzOrder-goodsApply-page .apply-main-table td.plan-creator-col .cell {
  white-space: nowrap !important;
}

/* 弹窗表头控件：与到货验收一致，使用 list-page 标准高度 32px */
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel.list-query-panel,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel.form-fields-container {
  flex: 0 0 auto;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 12px 8px !important;
  background: #fff !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.04) !important;
  width: 100% !important;
  max-width: 100% !important;
  box-sizing: border-box !important;
  overflow: visible !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 32px;
  height: 32px;
  font-size: 13px;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 32px;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--udi-scan.in-hospital-scan-field {
  flex: 0 0 auto !important;
  min-width: 0;
  max-width: 320px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--udi-scan.in-hospital-scan-field .el-form-item {
  width: 100%;
}

/* 备注：固定适中宽度，避免通栏过长 */
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark {
  flex: 0 0 auto !important;
  min-width: 0;
  max-width: 280px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark .el-form-item__content {
  flex: 0 0 auto !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark .el-input {
  width: 220px !important;
  max-width: 220px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow {
  flex: 1 1 auto !important;
  min-width: 200px;
  max-width: 320px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-form-item {
  width: 100%;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-form-item__content {
  flex: 1 1 auto !important;
  min-width: 0;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-input {
  width: 100% !important;
  max-width: 280px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label {
  color: #f56c6c !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before {
  content: none !important;
  display: none !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-input,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-select,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-date-editor,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-form-item__content > * {
  width: 140px !important;
  max-width: 140px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-date-editor {
  width: 150px !important;
  max-width: 150px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content {
  max-width: 162px;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-supplier-readonly,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-select-compact {
  width: 162px !important;
  max-width: 162px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item__label {
  line-height: 32px;
  height: 32px;
  font-size: 13px;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item__content {
  line-height: 32px;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-input,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-select,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-select .el-input,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-autocomplete,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-date-editor,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-date-editor.el-input {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-input__inner,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-select .el-input__inner,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-date-editor .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
  font-size: 13px !important;
  box-sizing: border-box !important;
  border-color: #e2e8f0 !important;
  border-radius: 6px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-query-panel .el-input__icon {
  line-height: 32px !important;
  height: 32px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-toolbar.list-toolbar {
  flex: 0 0 auto;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-table-panel {
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
  overflow: visible;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-table-panel > .table-wrapper {
  overflow: hidden;
  border-bottom: none;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-modal-table-panel > .table-wrapper > .apply-detail-table {
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

/* 弹窗明细表头：与到货验收一致 */
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th.el-table__cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
  height: 34px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table thead th:nth-child(2) .cell {
  white-space: nowrap !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table thead th:nth-child(7) .cell {
  white-space: nowrap !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table tbody td.el-table__cell > .cell {
  line-height: 28px !important;
  min-height: 28px !important;
  box-sizing: border-box;
}

/* 覆盖上行通用 line-height，保证名称/规格与编码、单位水平对齐 */
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table tbody td.detail-col-text-wrap.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  line-height: normal !important;
  min-height: 28px !important;
  white-space: normal;
  word-break: break-word;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table tbody td.detail-col-text-wrap .detail-text-cell-2line {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 20px;
  max-height: 40px;
  width: 100%;
  word-break: break-all;
}

/* 明细表行悬停、勾选高亮 */
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr > td,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr > td .cell {
  transition: none !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td .cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-select-col,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-column--selection {
  background-color: #D6EBFF !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td .cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.el-table-column--selection {
  background-color: #B8DAFF !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.gzOrder-goodsApply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection {
  background-color: #A0CBFF !important;
}

/* 明细表合计行：与表头同色 */
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  background-color: #f1f5f9 !important;
  border-bottom: none !important;
  position: relative;
  z-index: 30 !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper {
  z-index: 31 !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
  border-left: none !important;
  border-right: none !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr td:first-child,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr td:first-child {
  border-left: 1px solid #e2e8f0 !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr td:last-child,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr td:last-child {
  border-right: 1px solid #e2e8f0 !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table-column--selection .cell {
  font-size: 0;
}

/* 弹窗明细表滚动条 */
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  z-index: 2;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.gzOrder-goodsApply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

/* 主列表底栏/行高：与到货验收完完全全一致 */
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap,
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 8px 14px !important;
  position: relative !important;
  top: auto !important;
  line-height: 1 !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  padding: 0 !important;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  color: #606266;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  margin-left: auto !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transform: none !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  height: 28px !important;
  line-height: 28px !important;
  font-weight: normal !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container .el-pagination .btn-prev,
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container .el-pagination .btn-next,
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pager li {
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
  margin: 0 3px !important;
  box-sizing: border-box !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__sizes .el-input__inner,
html body .app-container.gzOrder-goodsApply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__editor .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-table-panel > .apply-main-table {
  margin-bottom: 0 !important;
  overflow: visible !important;
}
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}

/* 明细框「仓库 / 供应商 / 总金额」表头色（非 scoped，压过共享 #334155） */
html body .app-container.gzOrder-goodsApply-page .apply-main-table.el-table th.list-th-accent,
html body .app-container.gzOrder-goodsApply-page .apply-main-table.el-table th.list-th-accent.el-table__cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table.el-table th.list-th-accent > .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th.list-th-accent > .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent > .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right-header-wrapper th.list-th-accent,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right-header-wrapper th.list-th-accent > .cell,
html body .app-container.gzOrder-goodsApply-page .apply-main-table .el-table__fixed-right-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}
</style>
