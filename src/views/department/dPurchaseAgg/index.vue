<template>
  <div class="app-container list-page d-purchase-agg-page" :class="{ 'is-modal-open': open || templateDialogVisible || historyRefDialogVisible }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.purchaseBillNo"
              placeholder="申购单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" placeholder="仓库"/>
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectDepartment v-model="queryParams.departmentId" field-placeholder="科室" />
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
            <el-form-item prop="purchaseBillStatus" class="query-item-inline query-item-status">
              <el-select v-model="queryParams.purchaseBillStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
                <el-option v-for="dict in dict.type.purchase_status"
                           :key="dict.value"
                           :label="dict.value == '1' || dict.value == 1 ? '未审核' : dict.label"
                           :value="dict.value"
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
          v-hasPermi="['department:purchase:add']"
        >新增</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['department:purchase:export']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="purchaseList" class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleMainRowDblclick"
              :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
      <el-table-column label="序号" align="center" prop="index" show-overflow-tooltip resizable />
      <el-table-column label="申购单号" align="center" prop="purchaseBillNo" width="180" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.purchaseBillNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="制单日期" align="center" prop="createTime" width="180" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="科室" align="center" prop="department.name" width="120" show-overflow-tooltip resizable sortable label-class-name="list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'department.name')" />
      <el-table-column label="拆分状态" align="center" prop="splitStatus" width="100" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.splitStatus == 1" type="success" size="small">已拆分</el-tag>
          <el-tag v-else type="info" size="small">未拆分</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="制单人" align="center" prop="createrPersonName" width="100" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ formatCreatorName(scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="申购状态" align="center" prop="purchaseBillStatus" width="100" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <dict-tag v-if="scope.row.purchaseBillStatus != '1' && scope.row.purchaseBillStatus != 1" :options="dict.type.purchase_status" :value="scope.row.purchaseBillStatus"/>
          <el-tag v-else type="primary">未审核</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="紧急程度" align="center" prop="urgencyLevel" width="100" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.urgency_level" :value="scope.row.urgencyLevel"/>
        </template>
      </el-table-column>
      <el-table-column label="总金额" align="center" prop="totalAmount" width="120" show-overflow-tooltip resizable sortable label-class-name="list-th-accent">
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount && parseFloat(scope.row.totalAmount) > 0">¥{{ scope.row.totalAmount | formatCurrency }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="期望到货日期" align="center" prop="expectedDeliveryDate" width="160" min-width="160" label-class-name="col-expected-delivery-header" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.expectedDeliveryDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" prop="auditPersonName" width="100" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ formatAuditPersonName(scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="审核时间" align="center" prop="auditDate" width="180" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span v-if="isAuditedPurchase(scope.row) && scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="驳回原因" align="center" prop="rejectReason" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ formatRejectReason(scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" width="150" show-overflow-tooltip resizable />
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="230">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-view"
              @click="handleView(scope.row)"
              v-if="isViewOnlyPurchase(scope.row)"
              style="padding: 0 5px; margin: 0;"
            >查看</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-download"
              @click="handleExportRowDetail(scope.row)"
              v-hasPermi="['department:purchase:export']"
              style="padding: 0 5px; margin: 0;"
            >导出明细</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              
              @click="handleUpdate(scope.row)"
              v-hasPermi="['department:purchase:edit']"
              v-if="isEditablePurchase(scope.row)"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['department:purchase:remove']"
              v-if="isEditablePurchase(scope.row)"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div class="apply-pagination-wrap apply-pager-bar" ref="paginationWrap">
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>
        <span class="summary-text">总金额:</span>
        <span class="summary-amt">{{ listTotalAmtFormatted }}</span>
        <span class="summary-text">，当前页金额:</span>
        <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 添加或修改汇总申购对话框（布局对齐到货验收 apply-modal；引用模板-SG 嵌套在编辑框内） -->
    <!-- 方案 A：常驻挂载 + v-show，关窗先藏再异步 reset -->
    <DPurchaseAggEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
    <!-- 引用历史单据（样式对齐科室申领） -->
    <DPurchaseAggHistoryRefDialog v-if="historyRefDialogVisible" />
    <!-- 维护模板名称：最上层（盖过引用模板-SG） -->
    <DPurchaseAggNewTemplateNameDialog v-if="newTemplateNameDialogVisible" />
  </div>
</template>

<script>
import { listPurchaseAgg, getPurchaseAgg, delPurchaseAgg, addPurchaseAgg, updatePurchaseAgg } from "@/api/department/purchaseAgg";
import { listApplyTemplate, getApplyTemplate, addApplyTemplate, updateApplyTemplate, deleteApplyTemplate } from "@/api/department/applyTemplate";
import { listFixedNumberForPurchaseAgg } from "@/api/monitoring/fixedNumber";
import { normalizeMaterialSearchKeyword } from '@/utils/materialSearch';
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectDepartment from '@/components/SelectModel/SelectDepartment';
import { buildAggEntryPickKey, fillAggEntryFromFixedNumber, formatIsGzLabel } from '@/utils/purchaseAggEntry';
import { assertBillHasMaterialEntries, normalizeBillMaterialLineQtyDefaultOne } from '@/utils/billEntryValidate';
import { runConfiguredTableExport } from '@/utils/tableExportRunner'
import { parseTime } from '@/utils/ruoyi';

function buildListDefaultDateRange() {
  const today = new Date();
  const endDate = parseTime(today, '{y}-{m}-{d}') + ' 23:59:59';
  const begin = new Date(today);
  begin.setDate(begin.getDate() - 5);
  const beginDate = parseTime(begin, '{y}-{m}-{d}') + ' 00:00:00';
  return { beginDate, endDate };
}

function buildHistoryRefDefaultDateRange() {
  const today = new Date();
  const endDate = parseTime(today, '{y}-{m}-{d}');
  const begin = new Date(today);
  begin.setDate(begin.getDate() - 5);
  const beginDate = parseTime(begin, '{y}-{m}-{d}');
  return { beginDate, endDate };
}

export default {
  // 须与菜单 path「dPurchaseAgg」→ 路由 name「DPurchaseAgg」一致，keep-alive 才能保留操作状态
  name: "DPurchaseAgg",
  dicts: ['purchase_status', 'urgency_level'],
  components: {
    SelectWarehouse,
    SelectDepartment,
    DPurchaseAggEditDialog: () => import('./components/DPurchaseAggEditDialog'),
    DPurchaseAggHistoryRefDialog: () => import('./components/DPurchaseAggHistoryRefDialog'),
    DPurchaseAggNewTemplateNameDialog: () => import('./components/DPurchaseAggNewTemplateNameDialog')
  },
  data() {
    return {
      // 遮罩层
      loading: false, // A2：延后拉数前勿卡住转圈
      DialogComponentShow: false,
      // 引用历史单据
      historyRefDialogVisible: false,
      historyRefLoading: false,
      historyRefDetailLoading: false,
      historyRefBillList: [],
      historyRefTotal: 0,
      historyRefDetailList: [],
      historyRefDetailSelection: [],
      selectedHistoryRefBill: null,
      historyRefTableHeight: 420,
      historyRefQuery: {
        pageNum: 1,
        pageSize: 10,
        purchaseBillNo: null,
        purchaseBillStatus: '2',
        beginDate: null,
        endDate: null
      },
      currentRow: null, // 当前选择耗材的行
      // 选中数组
      ids: [],
      // 子表选中数据
      checkedDepPurchaseApplyEntry: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      mainTableHeight: 400,
      /** 弹窗明细表实测高度（px）；按 table-wrapper 剩余空间铺满，避免合计被裁 */
      detailTableHeightPx: null,
      selectedRowMap: {},
      detailSelectedRowMap: {},
      // 总条数
      total: 0,
      totalInfo: { totalAmt: 0 },
      // 汇总申购表格数据
      purchaseList: [],
      // 汇总申购明细表格数据
      entryList: [],
      // 紧急程度文本显示
      urgencyLevelText: '',
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      // 引用模板弹窗（申购模板 SG，与申领 SL 隔离）
      templateDialogVisible: false,
      templateNameSearch: '',
      printTemplateList: [],
      selectedTemplate: null,
      templateDetailList: [],
      templateDetailPageNum: 1,
      templateDetailPageSize: 10,
      templateDetailSelection: [],
      templateDetailTableHeight: 280,
      templateDetailSortProp: '',
      templateDetailSortOrder: null,
      /** 新增制单模板（耗材档案） */
      addTemplateDialogVisible: false,
      addTemplateForm: { warehouseId: null, supplierId: null, materialKeyword: '', speciSearch: '' },
      addTemplateMaterialList: [],
      addTemplateTotal: 0,
      addTemplateDetailPageNum: 1,
      addTemplateDetailPageSize: 10,
      addTemplateTableHeight: 400,
      /** 跨页勾选：pickKey -> row（定数监测 materialId+warehouseId） */
      addTemplateSelectedMap: {},
      checkedAddTemplateEntry: [],
      addTemplateRules: {},
      addTemplateAppendMode: false,
      addTemplateLoading: false,
      newTemplateNameDialogVisible: false,
      newTemplateName: '',
      templateNameDialogMode: 'new',
      //是否显示
      action: true,
      // 新增明细后静默自动保存
      purchaseAutoSaveTimer: null,
      purchaseDraftSaving: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        purchaseBillNo: null,
        ...buildListDefaultDateRange(),
        warehouseId: null,
        departmentId: null,
        userId: null,
        purchaseBillStatus: null,
        urgencyLevel: null,
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        departmentId: [
          { required: true, message: "科室不能为空", trigger: "change" }
        ],
        urgencyLevel: [
          { required: true, message: "紧急程度不能为空", trigger: "blur" }
        ],
      }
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
      const list = this.purchaseList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    /** 弹窗明细表高度：优先用实测值铺满剩余区域（与采购计划/科室申领一致） */
    detailTableHeight() {
      if (this.detailTableHeightPx != null && this.detailTableHeightPx > 0) {
        return this.detailTableHeightPx;
      }
      return 'max(240px, calc(100vh - 360px))';
    },
    /** 引用模板明细默认排序 */
    templateDetailDefaultSort() {
      if (!this.templateDetailSortProp || !this.templateDetailSortOrder) {
        return {};
      }
      return { prop: this.templateDetailSortProp, order: this.templateDetailSortOrder };
    },
    /** 引用模板-当前页的明细列表（先全量排序再前端分页） */
    templateDetailPageList() {
      if (!this.templateDetailList || this.templateDetailList.length === 0) {
        return [];
      }
      let list = this.templateDetailList.slice();
      const prop = this.templateDetailSortProp;
      const order = this.templateDetailSortOrder;
      if (prop && (order === 'ascending' || order === 'descending')) {
        list.sort((a, b) => {
          const cmp = this.sortByNested(a, b, prop);
          return order === 'ascending' ? cmp : -cmp;
        });
      }
      const start = (this.templateDetailPageNum - 1) * this.templateDetailPageSize;
      return list.slice(start, start + this.templateDetailPageSize);
    },
    /** 插入明细-SG：当前页定数监测数据（服务端分页） */
    addTemplateDetailPageList() {
      return this.addTemplateMaterialList || [];
    },
    addTemplateSelectedIds() {
      return Object.keys(this.addTemplateSelectedMap || {});
    },
    /** 新增明细后（或弹窗打开中）锁定科室，避免跨科室混入明细 */
    isDeptWhLocked() {
      return this.DialogComponentShow || (this.entryList && this.entryList.length > 0);
    },
    /** 当前明细已选 materialId_warehouseId，用于选品弹窗去重 */
    entryPickKeys() {
      return (this.entryList || [])
        .map(item => buildAggEntryPickKey(item))
        .filter(k => k);
    },
    /** 弹窗顶部金额（与明细合计一致） */
    headerAmountText() {
      const v = this.form && this.form.totalAmount;
      if (typeof this.formatAmount === 'function') {
        return this.formatAmount(v, '0');
      }
      const n = Number(v);
      return Number.isFinite(n) ? n.toFixed(2) : '0';
    },
    /** 审核人显示名 */
    auditorDisplayName() {
      const n = this.form && this.form.auditPersonName;
      if (n) {
        return n;
      }
      const p = this.form && this.form.auditPerson;
      if (p) {
        return p.nickName || p.userName || '—';
      }
      return '—';
    },
    /** 审核日期显示 */
    auditorDateText() {
      if (!this.form || !this.form.auditDate) {
        return '—';
      }
      return this.parseTime(this.form.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') || '—';
    }
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数
  },
  mounted() {
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    const that = this;
    this._templateDetailTableResize = () => {
      if (that.templateDialogVisible) that.calcTemplateDetailTableHeight();
    };
    window.addEventListener('resize', this._templateDetailTableResize);
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList();
          this.prefetchEditDialog();
      });
    });
  },
  activated() {
    this.scheduleApplyLayoutRefresh();
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
    if (this._templateDetailTableResize) {
      window.removeEventListener('resize', this._templateDetailTableResize);
    }
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    '$store.state.app.sidebarNavTick'(nav) {
      this.handleSidebarNavTick(nav);
    },
    open(val) {
      if (val) {
        this.detailTableHeightPx = null;
        this.scheduleDetailTableHeightRefresh();
      } else {
        this.detailTableHeightPx = null;
      }
    },
    entryList() {
      if (this.open) {
        this.scheduleDetailTableHeightRefresh();
      }
    },
    templateDialogVisible(val) {
      if (val) {
        this.$nextTick(() => {
          setTimeout(() => this.calcTemplateDetailTableHeight(), 120);
        });
      }
    },
    addTemplateDetailPageList: {
      handler(list) {
        if (!this.addTemplateDialogVisible || !list || !this.$refs.addTemplateEntryTable) return;
        this.$nextTick(() => {
          list.forEach(row => {
            const key = this.getAddTemplateRowKey(row);
            this.$refs.addTemplateEntryTable.toggleRowSelection(row, !!(key && this.addTemplateSelectedMap[key]));
          });
          this.calcAddTemplateTableHeight();
        });
      },
      deep: true
    },
    addTemplateDialogVisible(val) {
      if (val) {
        this.$nextTick(() => {
          setTimeout(() => this.calcAddTemplateTableHeight(), 120);
        });
      }
    },
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/DPurchaseAggEditDialog').catch(() => {});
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
      if (this.open) {
        this.scheduleDetailTableHeightRefresh();
      }
    },
    /** 按弹窗明细区剩余高度铺满，消除按钮与明细过大间隙、合计被裁 */
    scheduleDetailTableHeightRefresh() {
      const run = () => {
        this.updateDetailTableHeight();
        this.layoutDetailTable();
      };
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 280].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    updateDetailTableHeight() {
      if (!this.open) return;
      const root = this.$el && this.$el.querySelector
        ? this.$el.querySelector('.local-modal-content.apply-modal-root-content')
        : null;
      const wrap = root && root.querySelector('.apply-modal-table-panel .table-wrapper');
      if (!wrap || !wrap.getBoundingClientRect) return;
      const h = Math.floor(wrap.clientHeight || wrap.getBoundingClientRect().height || 0);
      if (!h) return;
      const next = Math.max(240, h);
      if (this.detailTableHeightPx == null || Math.abs(this.detailTableHeightPx - next) >= 2) {
        this.detailTableHeightPx = next;
      }
    },
    /** 打开引用模板弹窗（申购 SG） */
    handleRefTemplate() {
      if (!this.form.departmentId) {
        this.$modal.msgWarning('请先选择科室');
        return;
      }
      this.templateDialogVisible = true;
      this.templateNameSearch = '';
      this.printTemplateList = [];
      this.selectedTemplate = null;
      this.templateDetailList = [];
      this.loadTemplateList();
      this.$nextTick(() => this.calcTemplateDetailTableHeight());
    },
    loadTemplateList(refresh) {
      listApplyTemplate({ templateName: this.templateNameSearch, templateType: 'SG' }).then(res => {
        // 前端再滤一层：仅保留申购(SG)，排除申领(SL)
        const rows = res.data || [];
        this.printTemplateList = rows.filter(t => {
          const type = (t && t.templateType != null ? String(t.templateType) : '').trim();
          return type === 'SG';
        });
        if (refresh) {
          return;
        }
        if (this.printTemplateList.length > 0 && !this.selectedTemplate) {
          this.onSelectTemplate(this.printTemplateList[0]);
        } else if (this.printTemplateList.length === 0) {
          this.selectedTemplate = null;
          this.templateDetailList = [];
        }
      }).catch(() => {
        this.printTemplateList = [];
      });
    },
    onSelectTemplate(item) {
      this.selectedTemplate = item;
      this.templateDetailPageNum = 1;
      this.templateDetailSelection = [];
      this.templateDetailSortProp = '';
      this.templateDetailSortOrder = null;
      getApplyTemplate(item.id).then(res => {
        const data = res.data || {};
        // 申购模板明细直接取耗材档案字段，不补库存/仓库
        this.templateDetailList = data.entryList || [];
        this.$nextTick(() => this.calcTemplateDetailTableHeight());
      }).catch(() => {
        this.templateDetailList = [];
      });
    },
    getTemplateDialogVm() {
      const edit = (this.$children || []).find(c => c && c.$options && c.$options.name === 'DPurchaseAggEditDialog');
      const fromEdit = edit && (edit.$children || []).find(c => c && c.$options && c.$options.name === 'DPurchaseAggTemplateDialog');
      if (fromEdit) return fromEdit;
      return (this.$children || []).find(c => c && c.$options && c.$options.name === 'DPurchaseAggTemplateDialog') || null;
    },
    calcTemplateDetailTableHeight() {
      this.$nextTick(() => {
        const dialog = this.getTemplateDialogVm();
        const el = (dialog && dialog.$refs && dialog.$refs.templateDetailTableInner)
          || document.querySelector('.template-dialog-content .template-detail-table-panel .table-wrapper');
        if (el && el.clientHeight) {
          this.templateDetailTableHeight = Math.max(el.clientHeight, 200);
        }
        this.$nextTick(() => {
          const table = dialog && dialog.$refs && dialog.$refs.templateDetailTable;
          if (table && typeof table.doLayout === 'function') {
            table.doLayout();
          }
        });
      });
    },
    closeTemplateDialog() {
      this.templateDialogVisible = false;
      this.templateNameSearch = '';
      this.printTemplateList = [];
      this.selectedTemplate = null;
      this.templateDetailList = [];
      this.templateDetailPageNum = 1;
      this.templateDetailPageSize = 10;
      this.templateDetailSelection = [];
      this.closeAddTemplateDialog();
    },
    handleTemplateDetailPagination() {},
    /** 确认引用：按模板明细（定数仓库+档案价）写入汇总申购 */
    confirmRefTemplate() {
      if (!this.selectedTemplate || !this.templateDetailList || this.templateDetailList.length === 0) {
        this.$message.warning('请选择有明细的制单模板');
        return;
      }
      const exist = new Set((this.entryList || []).map(i => buildAggEntryPickKey(i)).filter(Boolean));
      let addedCount = 0;
      let skip = 0;
      this.templateDetailList.forEach(entry => {
        if (!entry) {
          skip++;
          return;
        }
        const material = entry.material || {};
        const rawPrice = entry.unitPrice != null ? entry.unitPrice
          : (entry.price != null ? entry.price
            : (material.price != null ? material.price : null));
        const warehouseId = entry.warehouseId != null
          ? entry.warehouseId
          : (entry.stockWarehouseId != null ? entry.stockWarehouseId : null);
        const warehouseName = entry.warehouseName
          || (entry.stockWarehouse && entry.stockWarehouse.name)
          || '';
        const pickMaterial = {
          ...material,
          materialId: entry.materialId != null ? entry.materialId : material.id,
          price: rawPrice,
          warehouseId,
          warehouseName,
          isGz: material.isGz != null ? material.isGz : entry.isGz
        };
        const pickKey = buildAggEntryPickKey({
          materialId: pickMaterial.materialId,
          warehouseId: pickMaterial.warehouseId,
          isGz: pickMaterial.isGz
        });
        if (!pickKey || exist.has(pickKey)) {
          skip++;
          return;
        }
        const obj = {};
        if (entry.qty != null && entry.qty !== '') {
          obj.qty = String(entry.qty);
        }
        fillAggEntryFromFixedNumber(obj, pickMaterial);
        this.entryList.push(obj);
        exist.add(pickKey);
        addedCount++;
      });
      if (addedCount > 0) {
        this.calculateTotalAmount();
        this.debouncedAutoSavePurchase();
        this.$message.success(`已应用制单模板明细${skip > 0 ? `，已过滤 ${skip} 条重复` : ''}`);
        this.closeTemplateDialog();
      } else {
        this.$message.warning(skip > 0 ? '模板明细均已存在，未新增' : '请选择有明细的制单模板');
      }
    },
    handleTemplateDetailSelectionChange(val) {
      this.templateDetailSelection = val || [];
    },
    handleTemplateDetailSortChange({ prop, order }) {
      this.templateDetailSortProp = order ? (prop || '') : '';
      this.templateDetailSortOrder = order || null;
      this.templateDetailPageNum = 1;
    },
    getTemplateDetailTableRef() {
      const dialog = this.getTemplateDialogVm();
      return (dialog && dialog.$refs && dialog.$refs.templateDetailTable) || null;
    },
    handleTemplateDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') return;
      const table = this.getTemplateDetailTableRef();
      if (!table || typeof table.toggleRowSelection !== 'function') return;
      const selection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = selection.indexOf(row) !== -1;
      table.toggleRowSelection(row, !selected);
    },
    clearSelectedTemplate() {
      this.selectedTemplate = null;
      this.templateDetailList = [];
      this.templateDetailPageNum = 1;
      this.templateDetailSelection = [];
      this.templateDetailSortProp = '';
      this.templateDetailSortOrder = null;
      this.$nextTick(() => {
        const table = this.getTemplateDetailTableRef();
        if (table && typeof table.clearSelection === 'function') table.clearSelection();
        this.calcTemplateDetailTableHeight();
      });
    },
    handleRefreshTemplate() {
      this.selectedTemplate = null;
      this.templateDetailList = [];
      this.templateDetailPageNum = 1;
      this.templateDetailSelection = [];
      this.templateDetailSortProp = '';
      this.templateDetailSortOrder = null;
      this.loadTemplateList(true);
      this.$nextTick(() => {
        const table = this.getTemplateDetailTableRef();
        if (table && typeof table.clearSelection === 'function') table.clearSelection();
      });
      this.$message.success('已刷新，请重新选择模板');
    },
    handleDeleteTemplateItem(item) {
      if (!item || !item.id) return;
      this.$confirm('确定删除该制单模板吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return deleteApplyTemplate(item.id);
      }).then(() => {
        this.$message.success('删除成功');
        if (this.selectedTemplate && this.selectedTemplate.id === item.id) {
          this.selectedTemplate = null;
          this.templateDetailList = [];
          this.templateDetailPageNum = 1;
        }
        this.loadTemplateList();
      }).catch(() => {});
    },
    handleDeleteTemplateDetail() {
      if (!this.selectedTemplate) {
        this.$message.warning('请先选择模板');
        return;
      }
      const rows = this.templateDetailSelection;
      if (!rows || rows.length === 0) {
        this.$message.warning('请先在右侧明细中勾选要删除的行');
        return;
      }
      const set = new Set(rows);
      this.templateDetailList = this.templateDetailList.filter(entry => !set.has(entry));
      this.templateDetailSelection = [];
      this.$nextTick(() => {
        const table = this.getTemplateDetailTableRef();
        if (table && typeof table.clearSelection === 'function') table.clearSelection();
      });
      this.$message.success('已移除选中的明细，请点击保存按钮保存模板');
    },
    normalizeTemplateWarehouseId(row) {
      if (!row) return null;
      const raw = row.warehouseId != null ? row.warehouseId
        : (row.stockWarehouseId != null ? row.stockWarehouseId
          : (row.stockWarehouse && row.stockWarehouse.id != null ? row.stockWarehouse.id : null));
      if (raw == null || raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    },
    handleSaveTemplate() {
      if (!this.selectedTemplate || !this.selectedTemplate.id) {
        this.$message.warning('请先选择要保存的模板');
        return;
      }
      const entryList = (this.templateDetailList || []).map((e, i) => ({
        materialId: e.materialId,
        warehouseId: this.normalizeTemplateWarehouseId(e),
        qty: e.qty != null ? e.qty : 1,
        sortOrder: i + 1
      }));
      const missingWh = entryList.filter(e => e.materialId != null && e.warehouseId == null);
      if (missingWh.length > 0) {
        this.$message.warning('存在明细未关联仓库，请从定数监测重新插入后再保存');
        return;
      }
      updateApplyTemplate({
        id: this.selectedTemplate.id,
        templateName: this.selectedTemplate.templateName,
        templateType: 'SG',
        warehouseId: this.selectedTemplate.warehouseId,
        remark: this.selectedTemplate.remark,
        entryList
      }).then(() => {
        this.$message.success('保存成功');
        getApplyTemplate(this.selectedTemplate.id).then(res => {
          this.templateDetailList = (res.data && res.data.entryList) ? res.data.entryList : [];
          this.templateDetailPageNum = 1;
        });
      }).catch(() => {});
    },
    getAddTemplateRowKey(row) {
      if (!row) return null;
      if (row.pickKey) return String(row.pickKey);
      if (row.materialId != null && row.warehouseId != null) {
        const gz = row.isGz != null ? String(row.isGz) : '';
        return gz ? `${row.materialId}_${row.warehouseId}_${gz}` : `${row.materialId}_${row.warehouseId}`;
      }
      return row.id != null ? String(row.id) : null;
    },
    loadAddTemplateFixedList() {
      this.addTemplateLoading = true;
      const kw = normalizeMaterialSearchKeyword((this.addTemplateForm.materialKeyword || '').trim());
      const spec = normalizeMaterialSearchKeyword((this.addTemplateForm.speciSearch || '').trim());
      const q = {
        pageNum: this.addTemplateDetailPageNum,
        pageSize: this.addTemplateDetailPageSize
      };
      if (this.addTemplateForm.warehouseId != null && this.addTemplateForm.warehouseId !== '') {
        q.warehouseId = this.addTemplateForm.warehouseId;
      }
      if (this.addTemplateForm.supplierId != null && this.addTemplateForm.supplierId !== '') {
        q.supplierId = this.addTemplateForm.supplierId;
      }
      if (kw) q.materialName = kw;
      if (spec) q.materialSpeci = spec;
      return listFixedNumberForPurchaseAgg(q).then(res => {
        this.addTemplateMaterialList = (res && res.rows) ? res.rows : [];
        this.addTemplateTotal = res && res.total != null ? Number(res.total) : 0;
        this.$nextTick(() => this.calcAddTemplateTableHeight());
      }).catch(() => {
        this.addTemplateMaterialList = [];
        this.addTemplateTotal = 0;
      }).finally(() => {
        this.addTemplateLoading = false;
      });
    },
    openAddTemplateDialog() {
      if (this.selectedTemplate) {
        this.addTemplateAppendMode = true;
        this.addTemplateForm = { warehouseId: null, supplierId: null, materialKeyword: '', speciSearch: '' };
        this.addTemplateMaterialList = [];
        this.addTemplateTotal = 0;
        this.checkedAddTemplateEntry = [];
        this.addTemplateDetailPageNum = 1;
        this.addTemplateDetailPageSize = 10;
        this.addTemplateSelectedMap = {};
        this.addTemplateDialogVisible = true;
        this.loadAddTemplateFixedList();
      } else {
        this.templateNameDialogMode = 'new';
        this.newTemplateName = '';
        this.newTemplateNameDialogVisible = true;
      }
    },
    openSaveAsTemplateDialog() {
      const list = this.entryList || [];
      if (!list.length) {
        this.$message.warning('请先添加明细后再另存为模板');
        return;
      }
      this.templateNameDialogMode = 'saveAs';
      this.newTemplateName = '';
      this.newTemplateNameDialogVisible = true;
    },
    /** 引用历史单据：日期控件只选天，查询时补齐整天起止 */
    normalizeHistoryRefDay(val, endOfDay) {
      if (val == null || val === '') return null;
      const day = String(val).trim().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
      return endOfDay ? `${day} 23:59:59` : `${day} 00:00:00`;
    },
    buildHistoryRefDefaultQuery(pageSize) {
      const range = buildHistoryRefDefaultDateRange();
      return {
        pageNum: 1,
        pageSize: pageSize || 10,
        purchaseBillNo: null,
        purchaseBillStatus: '2',
        beginDate: range.beginDate,
        endDate: range.endDate
      };
    },
    fmtHistoryRefQty(v) {
      if (v == null || v === '') return '—';
      const n = Number(v);
      return Number.isFinite(n) ? n : v;
    },
    historyRefBillRowClassName({ row }) {
      if (this.selectedHistoryRefBill && row && this.selectedHistoryRefBill.id === row.id) {
        return 'history-ref-bill-row--selected';
      }
      return '';
    },
    openHistoryRefDialog() {
      if (!this.form || !this.form.departmentId) {
        this.$message.warning('请先选择科室');
        return;
      }
      this.historyRefQuery = this.buildHistoryRefDefaultQuery(10);
      this.historyRefBillList = [];
      this.historyRefTotal = 0;
      this.historyRefDetailList = [];
      this.historyRefDetailSelection = [];
      this.selectedHistoryRefBill = null;
      this.historyRefDialogVisible = true;
      this.loadHistoryRefBillList();
      this.$nextTick(() => this.calcHistoryRefTableHeight());
    },
    closeHistoryRefDialog() {
      this.historyRefDialogVisible = false;
      this.historyRefBillList = [];
      this.historyRefDetailList = [];
      this.historyRefDetailSelection = [];
      this.selectedHistoryRefBill = null;
      this.historyRefTotal = 0;
    },
    handleHistoryRefSearch() {
      this.historyRefQuery.pageNum = 1;
      this.loadHistoryRefBillList();
    },
    handleHistoryRefReset() {
      this.historyRefQuery = this.buildHistoryRefDefaultQuery(this.historyRefQuery.pageSize || 10);
      this.loadHistoryRefBillList();
    },
    loadHistoryRefBillList() {
      this.historyRefLoading = true;
      const params = {
        ...this.historyRefQuery,
        beginDate: this.normalizeHistoryRefDay(this.historyRefQuery.beginDate, false),
        endDate: this.normalizeHistoryRefDay(this.historyRefQuery.endDate, true),
        departmentId: this.form && this.form.departmentId != null ? this.form.departmentId : null,
        orderByColumn: 'create_time',
        isAsc: 'desc'
      };
      listPurchaseAgg(params).then(res => {
        let rows = res.rows || [];
        // 编辑当前单时，列表中排除自身，避免自引用
        if (this.form && this.form.id != null) {
          const curId = String(this.form.id);
          rows = rows.filter(r => r && String(r.id) !== curId);
        }
        this.historyRefBillList = rows;
        this.historyRefTotal = res.total != null ? Number(res.total) : 0;
        this.selectedHistoryRefBill = null;
        this.historyRefDetailList = [];
        this.historyRefDetailSelection = [];
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
          if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow();
          this.calcHistoryRefTableHeight();
        });
      }).catch(() => {
        this.historyRefBillList = [];
        this.historyRefTotal = 0;
      }).finally(() => {
        this.historyRefLoading = false;
      });
    },
    getHistoryRefDialogVm() {
      return (this.$children || []).find(c => c && c.$options && c.$options.name === 'DPurchaseAggHistoryRefDialog') || null;
    },
    onSelectHistoryRefBill(row) {
      if (!row || !row.id) {
        this.selectedHistoryRefBill = null;
        this.historyRefDetailList = [];
        this.historyRefDetailSelection = [];
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
          if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow();
        });
        return;
      }
      if (this.selectedHistoryRefBill && this.selectedHistoryRefBill.id === row.id) {
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
          if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow(row);
        });
        return;
      }
      this.selectedHistoryRefBill = row;
      this.historyRefDetailLoading = true;
      this.historyRefDetailSelection = [];
      this.$nextTick(() => {
        const dialog = this.getHistoryRefDialogVm();
        const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
        if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow(row);
      });
      getPurchaseAgg(row.id).then(res => {
        const data = (res && res.data) ? res.data : {};
        this.historyRefDetailList = data.entryList || [];
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const table = dialog && dialog.$refs && dialog.$refs.historyRefDetailTable;
          if (table && typeof table.clearSelection === 'function') table.clearSelection();
          this.calcHistoryRefTableHeight();
        });
      }).catch(() => {
        this.historyRefDetailList = [];
      }).finally(() => {
        this.historyRefDetailLoading = false;
      });
    },
    handleHistoryRefDetailSelectionChange(rows) {
      this.historyRefDetailSelection = rows || [];
    },
    handleHistoryRefDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') return;
      const dialog = this.getHistoryRefDialogVm();
      const table = dialog && dialog.$refs && dialog.$refs.historyRefDetailTable;
      if (!table || typeof table.toggleRowSelection !== 'function') return;
      const selection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = selection.indexOf(row) !== -1;
      table.toggleRowSelection(row, !selected);
    },
    calcHistoryRefTableHeight() {
      if (!this.historyRefDialogVisible) return;
      const run = () => {
        const wraps = document.querySelectorAll('.history-ref-table-wrap');
        if (!wraps || !wraps.length) return;
        const rect = wraps[0].getBoundingClientRect();
        const h = Math.floor(rect.height || 0);
        if (h >= 160 && Math.abs(this.historyRefTableHeight - h) >= 2) {
          this.historyRefTableHeight = h;
        }
      };
      this.$nextTick(run);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
      ;[50, 120, 300].forEach(ms => setTimeout(run, ms));
    },
    /** 确认引用历史明细：按 materialId+warehouseId+isGz 去重写入 */
    confirmRefHistoryBill() {
      const rows = this.historyRefDetailSelection || [];
      if (!rows.length) {
        this.$message.warning('请勾选要引用的明细');
        return;
      }
      const exist = new Set((this.entryList || []).map(i => buildAggEntryPickKey(i)).filter(Boolean));
      let added = 0;
      let skipped = 0;
      rows.forEach(entry => {
        if (!entry || entry.materialId == null) {
          skipped++;
          return;
        }
        const material = entry.material || {};
        const pickMaterial = {
          materialId: entry.materialId,
          id: entry.materialId,
          code: entry.materialCode || material.code || entry.code || '',
          name: entry.materialName || material.name || '',
          speci: entry.materialSpec || material.speci || '',
          model: entry.model || material.model || '',
          unitName: entry.unit || (material.fdUnit && material.fdUnit.unitName) || material.unitName || '',
          price: entry.unitPrice != null ? entry.unitPrice : material.price,
          brand: entry.brand || material.brand || '',
          supplierName: entry.supplierName || (material.supplier && material.supplier.name) || material.supplierName || '',
          factoryName: entry.producer || (material.fdFactory && material.fdFactory.factoryName) || material.factoryName || '',
          warehouseId: entry.warehouseId,
          warehouseName: entry.warehouseName || '',
          isGz: entry.isGz != null ? entry.isGz : material.isGz
        };
        const pickKey = buildAggEntryPickKey({
          materialId: pickMaterial.materialId,
          warehouseId: pickMaterial.warehouseId,
          isGz: pickMaterial.isGz
        });
        if (!pickKey || exist.has(pickKey)) {
          skipped++;
          return;
        }
        const obj = {};
        if (entry.qty != null && entry.qty !== '') {
          obj.qty = String(entry.qty);
        }
        fillAggEntryFromFixedNumber(obj, pickMaterial);
        this.entryList.push(obj);
        exist.add(pickKey);
        added++;
      });
      if (added > 0) {
        this.calculateTotalAmount();
        this.debouncedAutoSavePurchase();
        this.$message.success(`已引用 ${added} 条明细${skipped > 0 ? `，跳过 ${skipped} 条重复` : ''}`);
        this.closeHistoryRefDialog();
      } else {
        this.$message.warning(skipped > 0 ? '所选明细均已存在，未新增' : '请勾选要引用的明细');
      }
    },
    closeAddTemplateDialog() {
      this.addTemplateDialogVisible = false;
      this.addTemplateAppendMode = false;
      this.addTemplateForm = { warehouseId: null, supplierId: null, materialKeyword: '', speciSearch: '' };
      this.addTemplateMaterialList = [];
      this.addTemplateTotal = 0;
      this.checkedAddTemplateEntry = [];
      this.addTemplateSelectedMap = {};
    },
    handleAddTemplateSearch() {
      this.addTemplateDetailPageNum = 1;
      this.loadAddTemplateFixedList();
    },
    handleAddTemplateReset() {
      this.addTemplateForm = { warehouseId: null, supplierId: null, materialKeyword: '', speciSearch: '' };
      this.addTemplateDetailPageNum = 1;
      this.loadAddTemplateFixedList();
    },
    handleAddTemplateDetailPagination() {
      this.loadAddTemplateFixedList();
    },
    calcAddTemplateTableHeight() {
      if (!this.addTemplateDialogVisible) return;
      const run = () => {
        const panel = this.$refs.addTemplateTablePanel;
        const pagWrap = this.$refs.addTemplatePaginationWrap;
        if (!panel || !panel.getBoundingClientRect) return;
        const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
        if (!panelH) return;
        const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8;
        const next = Math.floor(panelH - pagH);
        const height = Math.max(200, next);
        if (Math.abs(this.addTemplateTableHeight - height) >= 2) {
          this.addTemplateTableHeight = height;
        }
        this.$nextTick(() => {
          const table = this.$refs.addTemplateEntryTable;
          if (table && table.doLayout) table.doLayout();
        });
      };
      this.$nextTick(run);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
      ;[50, 120, 300].forEach(ms => setTimeout(run, ms));
    },
    addTemplateDetailRowClassName({ row }) {
      const key = this.getAddTemplateRowKey(row);
      if (key && this.addTemplateSelectedMap && this.addTemplateSelectedMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    handleAddTemplateRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') return;
      const table = this.$refs.addTemplateEntryTable;
      if (!table) return;
      const key = this.getAddTemplateRowKey(row);
      const selected = !!(key && this.addTemplateSelectedMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    handleAddTemplateEntrySelectionChange(rows) {
      this.checkedAddTemplateEntry = rows || [];
      const pageList = this.addTemplateDetailPageList || [];
      const pageKeys = new Set(pageList.map(r => this.getAddTemplateRowKey(r)).filter(Boolean));
      Object.keys(this.addTemplateSelectedMap || {}).forEach(k => {
        if (pageKeys.has(k)) {
          this.$delete(this.addTemplateSelectedMap, k);
        }
      });
      (rows || []).forEach(row => {
        const key = this.getAddTemplateRowKey(row);
        if (key) this.$set(this.addTemplateSelectedMap, key, row);
      });
    },
    submitAddTemplate() {
      const list = Object.values(this.addTemplateSelectedMap || {});
      if (list.length === 0) {
        this.$message.warning('请至少勾选一条耗材明细');
        return;
      }
      if (this.addTemplateAppendMode && this.selectedTemplate) {
        const existingKeys = new Set(
          (this.templateDetailList || []).map(e => buildAggEntryPickKey({
            materialId: e.materialId,
            warehouseId: e.warehouseId,
            isGz: e.material && e.material.isGz != null ? e.material.isGz : e.isGz
          })).filter(Boolean)
        );
        const duplicates = list.filter(row => {
          const key = buildAggEntryPickKey({
            materialId: row.materialId != null ? row.materialId : row.id,
            warehouseId: row.warehouseId,
            isGz: row.isGz
          });
          return key && existingKeys.has(key);
        });
        if (duplicates.length > 0) {
          const name = (duplicates[0].name || duplicates[0].code || '该耗材');
          this.$message.warning('【' + name + '】该产品在该仓库已存在模板中了，请勿重复维护！');
          return;
        }
        const newEntries = list.map(row => ({
          materialId: row.materialId != null ? row.materialId : row.id,
          warehouseId: this.normalizeTemplateWarehouseId(row),
          warehouseName: row.warehouseName || '',
          material: {
            id: row.materialId != null ? row.materialId : row.id,
            code: row.code,
            name: row.name,
            speci: row.speci,
            model: row.model,
            price: row.price,
            isGz: row.isGz,
            brand: row.brand,
            registerNo: row.registerNo,
            fdUnit: row.fdUnit || (row.unitName ? { unitName: row.unitName } : null),
            fdFactory: row.fdFactory || (row.factoryName ? { factoryName: row.factoryName } : null),
            supplier: row.supplier || (row.supplierName ? { name: row.supplierName } : null)
          },
          qty: 1
        }));
        if (newEntries.some(e => e.warehouseId == null)) {
          this.$message.warning('所选明细缺少仓库信息，请从定数监测重新选择');
          return;
        }
        this.templateDetailList = (this.templateDetailList || []).concat(newEntries);
        this.$message.success('已插入明细，请点击保存按钮保存模板');
        this.closeAddTemplateDialog();
        return;
      }
      const templateName = '申购模板_' + this.parseTime(new Date(), '{y}-{m}-{d} {h}:{i}');
      addApplyTemplate({
        templateName,
        templateType: 'SG',
        warehouseId: null,
        remark: '',
        entryList: list.map(row => ({
          materialId: row.materialId != null ? row.materialId : row.id,
          warehouseId: this.normalizeTemplateWarehouseId(row),
          qty: 1
        }))
      }).then(() => {
        this.$message.success('保存成功');
        this.closeAddTemplateDialog();
        if (this.templateDialogVisible) this.loadTemplateList();
      }).catch(() => {
        this.$message.error('保存失败');
      });
    },
    closeNewTemplateNameDialog() {
      this.newTemplateNameDialogVisible = false;
      this.newTemplateName = '';
      this.templateNameDialogMode = 'new';
    },
    confirmNewTemplateName() {
      const name = (this.newTemplateName || '').trim();
      if (!name) {
        this.$message.warning('请输入模板名称');
        return;
      }
      if (this.templateNameDialogMode === 'saveAs') {
        this.confirmSaveAsTemplate(name);
        return;
      }
      addApplyTemplate({ templateName: name, templateType: 'SG', warehouseId: null, remark: '', entryList: [] }).then(() => {
        this.$message.success('模板已创建，可点击新增插入明细后再保存');
        this.closeNewTemplateNameDialog();
        this.loadTemplateList();
      }).catch(() => {
        this.$message.error('创建失败');
      });
    },
    confirmSaveAsTemplate(templateName) {
      const list = this.entryList || [];
      if (!list.length) {
        this.$message.warning('请先添加明细后再另存为模板');
        return;
      }
      const merged = new Map();
      list.forEach(row => {
        const materialId = row && row.materialId != null ? row.materialId : null;
        if (materialId == null || materialId === '') return;
        const warehouseId = row.warehouseId != null ? row.warehouseId : null;
        const key = buildAggEntryPickKey({ materialId, warehouseId, isGz: row.isGz }) || String(materialId);
        const qtyNum = Number(row.qty);
        const qty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1;
        if (merged.has(key)) {
          const prev = merged.get(key);
          prev.qty = Number(prev.qty || 0) + qty;
        } else {
          merged.set(key, { materialId, warehouseId, qty });
        }
      });
      const entryList = [...merged.values()].map((e, i) => ({
        materialId: e.materialId,
        warehouseId: e.warehouseId != null ? e.warehouseId : null,
        qty: e.qty,
        sortOrder: i + 1
      }));
      if (!entryList.length) {
        this.$message.warning('明细中没有有效的耗材，无法另存为模板');
        return;
      }
      addApplyTemplate({
        templateName,
        templateType: 'SG',
        warehouseId: null,
        remark: '',
        entryList
      }).then(() => {
        this.$message.success('已另存为申购模板，可在引用模板-SG中使用');
        this.closeNewTemplateNameDialog();
      }).catch(() => {
        this.$message.error('另存为模板失败');
      });
    },
    scheduleApplyLayoutRefresh() {
      const run = () => this.updateMainTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 300].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      // 勿再 +8：多留的空隙会把滑动条抬高；按翻页真实高度铺满，条贴底栏
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) {
          table.doLayout();
        }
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
      if (!path) {
        return '';
      }
      const normalized = String(path).replace(/\\/g, '/');
      if (normalized.length > 1 && normalized.endsWith('/')) {
        return normalized.slice(0, -1);
      }
      return normalized;
    },
    isCurrentPagePath(navPath) {
      return this.normalizeRoutePath(navPath) === this.normalizeRoutePath(this.$route.path);
    },
    handleSidebarNavTick(nav) {
      if (!nav || !this.isCurrentPagePath(nav.path)) {
        return;
      }
      if (nav.tick === this._lastSidebarNavTick) {
        return;
      }
      this._lastSidebarNavTick = nav.tick;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : '';
    },
    sortByNested(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return '';
        const keys = path.split('.');
        let v = obj;
        for (const k of keys) {
          v = v && v[k];
        }
        return v != null ? String(v) : '';
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    sortByNestedNumber(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return NaN;
        const keys = path.split('.');
        let v = obj;
        for (const k of keys) {
          v = v && v[k];
        }
        const n = Number(v);
        return isNaN(n) ? NaN : n;
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return -1;
      if (isNaN(vb)) return 1;
      return va - vb;
    },
    sortByEntryText(a, b, field) {
      const pick = (row) => {
        const v = row && row[field];
        return v != null && String(v).trim() !== '' ? String(v) : '';
      };
      return pick(a).localeCompare(pick(b), 'zh-CN');
    },
    sortByEntryMaterialCode(a, b) {
      const pick = (row) => {
        if (!row) return '';
        return row.materialCode || (row.material && row.material.code) || row.code || '';
      };
      return String(pick(a)).localeCompare(String(pick(b)), 'zh-CN');
    },
    applyMainRowClassName({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table || !this.purchaseList || !this.purchaseList.length) {
        return;
      }
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length) {
        return;
      }
      this.purchaseList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    formatIsGzLabel,
    formatCreatorName(row) {
      if (!row) return '--';
      const name = row.createrPersonName
        || (row.user && (row.user.nickName || row.user.userName));
      return name || '--';
    },
    formatAuditPersonName(row) {
      if (!row || !this.isAuditedPurchase(row)) return '--';
      return row.auditPersonName || '--';
    },
    isAuditedPurchase(row) {
      const s = row && row.purchaseBillStatus;
      return s === 2 || s === '2';
    },
    isRejectedPurchase(row) {
      const s = row && row.purchaseBillStatus;
      return s === 3 || s === '3';
    },
    formatRejectReason(row) {
      if (!row) return '--';
      const parts = [];
      if (row.rejectReason && String(row.rejectReason).trim()) {
        parts.push(String(row.rejectReason).trim());
      }
      if (row.splitPlanRejectReason && String(row.splitPlanRejectReason).trim()) {
        parts.push(String(row.splitPlanRejectReason).trim());
      }
      return parts.length ? parts.join('；') : '--';
    },
    /** 已审核或已驳回：仅查看，不可改 */
    isViewOnlyPurchase(row) {
      return this.isAuditedPurchase(row) || this.isRejectedPurchase(row);
    },
    /** 仅待审核且未拆分可编辑 */
    isEditablePurchase(row) {
      if (!row) {
        return false;
      }
      const s = row.purchaseBillStatus;
      const pending = s === 1 || s === '1';
      const split = row.splitStatus;
      const notSplit = split == null || split === 0 || split === '0';
      return pending && notSplit;
    },
    normalizePurchaseBillStatus(status) {
      if (status == 1 || status === '1') {
        return '1';
      }
      if (status == 2 || status === '2') {
        return '2';
      }
      if (status == 3 || status === '3') {
        return '3';
      }
      return status != null ? String(status) : null;
    },
    /** 查询汇总申购列表 */
    getList() {
      this.loading = true;
      const queryParams = { ...this.queryParams };
      listPurchaseAgg(queryParams).then(response => {
        this.purchaseList = response.rows;
        this.total = response.total;
        const ti = response.totalInfo || {};
        const raw = ti.totalAmt != null ? ti.totalAmt : 0;
        const amt = Number(raw);
        this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 };
        this.loading = false;
        if ((!Number.isFinite(amt) || amt === 0) && this.total > 0) {
          this.fillListTotalAmtFallback(queryParams);
        }
        this.$nextTick(() => {
          this.restoreMainPageSelection();
          this.scheduleApplyLayoutRefresh();
        });
      }).catch(() => {
        this.loading = false;
        this.scheduleApplyLayoutRefresh();
      });
    },
    fillListTotalAmtFallback(queryParams) {
      const pageSize = Math.min(Number(this.total) || 0, 5000);
      if (pageSize <= 0) return;
      listPurchaseAgg({ ...queryParams, pageNum: 1, pageSize }).then(res => {
        const rows = (res && res.rows) || [];
        const sum = rows.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
        if (Number.isFinite(sum) && sum !== 0) {
          this.totalInfo = { totalAmt: sum };
        }
      }).catch(() => {});
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
    },
    // 取消按钮：v-show 瞬时隐藏，再异步清空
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

    cancel() {
      if (this.purchaseAutoSaveTimer) {
        clearTimeout(this.purchaseAutoSaveTimer);
        this.purchaseAutoSaveTimer = null;
      }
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
        purchaseBillNo: null,
        purchaseBillDate: null,
        departmentId: null,
        userId: null,
        userName: null,
        purchaseBillStatus: null,
        totalAmount: null,
        urgencyLevel: null,
        expectedDeliveryDate: null,
        auditPersonName: null,
        auditPerson: null,
        auditDate: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        remark: null
      };
      this.entryList = [];
      this.detailSelectedRowMap = {};
      this.resetForm("form");
    },
    //数量改变事件
    qtyChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.calculateTotalAmount();
    },
    //价格改变事件
    priceChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.calculateTotalAmount();
    },
    //计算总金额
    calculateTotalAmount(){
      let total = 0;
      this.entryList.forEach(item => {
        if(item.amt){
          total += parseFloat(item.amt);
        }
      });
      this.form.totalAmount = this.toMoneyStorage(total);
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.purchaseBillNo = null;
      this.queryParams.warehouseId = null;
      this.queryParams.departmentId = null;
      this.queryParams.purchaseBillStatus = null;
      Object.assign(this.queryParams, buildListDefaultDateRange());
      this.handleQuery();
    },
    // 多选框选中数据（跨页缓存）
    handleSelectionChange(selection) {
      const pageKeys = (this.purchaseList || [])
        .map((row) => this.getApplyMainRowKey(row))
        .filter(Boolean);
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key);
        }
      });
      (selection || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key) {
          this.$set(this.selectedRowMap, key, row);
        }
      });
      const ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
      this.ids = ids;
      this.single = ids.length !== 1;
      this.multiple = !ids.length;
    },
    /** 明细表合计（合计标签在序号列，与到货验收弹窗一致） */
    getPurchaseSummaries(param) {
      const { columns, data } = param;
      const sums = columns.map(() => '');
      let summaryLabelPlaced = false;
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
          const values = data.map(row => {
            const v = row[prop];
            if (v === '' || v == null) return NaN;
            return Number(v);
          });
          if (!values.every(v => isNaN(v))) {
            const total = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
            sums[index] = this.formatQty(total);
          }
          return;
        }
        if (prop === 'amt') {
          const values = data.map(row => Number(row[prop]));
          if (!values.every(v => isNaN(v))) {
            const total = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
            sums[index] = '¥' + this.formatAmount(total);
          }
        }
      });
      return sums;
    },
    /** 弹窗明细表布局刷新 */
    layoutDetailTable() {
      const run = () => {
        const table = this.$refs.depPurchaseApplyEntry;
        if (table && table.doLayout) {
          table.doLayout();
        }
      };
      this.$nextTick(() => {
        run();
        requestAnimationFrame(run);
        [50, 120, 300].forEach((ms) => setTimeout(run, ms));
      });
    },
    /** 汇总申购明细行样式（序号 + 勾选高亮） */
    applyDetailRowClassName({ row, rowIndex }) {
      row.index = rowIndex + 1;
      const key = row.index != null ? row.index : rowIndex + 1;
      const classes = [];
      if (key != null && this.detailSelectedRowMap && this.detailSelectedRowMap[key]) {
        classes.push('apply-row-selected');
      }
      return classes.join(' ');
    },
    /** 汇总申购序号（弹窗明细用） */
    rowPurchaseEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    /** 双击行切换勾选（操作列/单号列除外） */
    handleMainRowDblclick(row, column) {
      if (!row) return;
      if (column && (column.type === 'selection' || column.label === '操作' || column.property === 'purchaseBillNo')) {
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
      const id = row.id
      getPurchaseAgg(id).then(response => {
        this.form = response.data;
        this.entryList = response.data.entryList || [];
        this.showEditDialog();
        this.action = false;

        this.form.purchaseBillStatus = this.normalizePurchaseBillStatus(response.data.purchaseBillStatus);
        // 设置紧急程度文本显示
        this.setUrgencyLevelText(response.data.urgencyLevel);
        // 确保紧急程度下拉框使用字符串值，避免显示纯数字
        this.form.urgencyLevel = response.data.urgencyLevel != null ? String(response.data.urgencyLevel) : '';

        this.title = "查看汇总申购";
        this.$nextTick(() => this.layoutDetailTable());
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      // 设置制单人为当前用户
      const currentUser = this.$store.state.user;
      if (currentUser) {
        this.form.userId = currentUser.userId;
        // 优先显示中文姓名（nickName），避免显示登录名 admin
        this.form.userName = currentUser.nickName || currentUser.name || currentUser.userName || '';
      }
      this.showEditDialog();
      this.form.purchaseBillStatus = '1';
      this.form.purchaseBillDate = this.getBillDate();
      this.form.urgencyLevel = '1';
      // 默认科室：取用户管理中维护的默认值
      const defaultDepartmentId = this.$store.getters.defaultDepartmentId || this.$store.state.user.defaultDepartmentId;
      if (defaultDepartmentId != null && defaultDepartmentId !== '') {
        this.form.departmentId = defaultDepartmentId;
      }
      this.title = "添加汇总申购";
      this.action = true;
      this.$nextTick(() => this.layoutDetailTable());
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      if (row && !this.isEditablePurchase(row)) {
        if (this.isRejectedPurchase(row)) {
          this.$modal.msgWarning('已驳回的汇总申购单不可修改');
        } else if (this.isAuditedPurchase(row)) {
          this.$modal.msgWarning('已审核的汇总申购单不可修改');
        } else {
          this.$modal.msgWarning('当前状态的汇总申购单不可修改');
        }
        return;
      }
      this.reset();
      const id = row.id || this.ids
      getPurchaseAgg(id).then(response => {
        const data = response.data || {};
        if (!this.isEditablePurchase(data)) {
          if (this.isRejectedPurchase(data)) {
            this.$modal.msgWarning('已驳回的汇总申购单不可修改');
          } else {
            this.$modal.msgWarning('当前状态的汇总申购单不可修改');
          }
          return;
        }
        this.form = response.data;
        // 优先使用后端返回的用户中文姓名，其次使用当前登录用户信息
        if (response.data.user) {
          this.form.userName =
            response.data.user.nickName ||
            response.data.user.name ||
            response.data.user.userName ||
            this.form.userName;
        } else if (!this.form.userName && this.form.userId) {
          const currentUser = this.$store.state.user;
          if (currentUser && currentUser.userId == this.form.userId) {
            this.form.userName = currentUser.nickName || currentUser.name || currentUser.userName || '';
          }
        }
        this.entryList = response.data.entryList || [];
        // 设置紧急程度文本显示
        this.setUrgencyLevelText(response.data.urgencyLevel);
        // 确保紧急程度下拉框使用字符串值，避免显示纯数字
        this.form.urgencyLevel = response.data.urgencyLevel != null ? String(response.data.urgencyLevel) : '';

        this.form.purchaseBillStatus = this.normalizePurchaseBillStatus(data.purchaseBillStatus);
        this.showEditDialog();
        this.action = true;
        this.title = "修改汇总申购";
        this.$nextTick(() => this.layoutDetailTable());
      });
    },
    /** 提交按钮 */
    submitForm() {
      if (this.form.id != null && !this.isEditablePurchase(this.form)) {
        if (this.isRejectedPurchase(this.form)) {
          this.$modal.msgError('已驳回的汇总申购单不可保存');
        } else {
          this.$modal.msgError('当前状态的汇总申购单不可保存');
        }
        return;
      }
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (!assertBillHasMaterialEntries(this.entryList, this)) {
            return;
          }
          normalizeBillMaterialLineQtyDefaultOne(this.entryList);
          this.calculateTotalAmount();
          const validEntries = this.entryList.filter(item => item.materialId);
          const missingWh = validEntries.filter(item => !item.warehouseId);
          if (missingWh.length > 0) {
            this.$modal.msgError("存在明细未关联仓库，请从仓库定数重新选品。");
            return;
          }
          const missingGz = validEntries.filter(item => !item.isGz);
          if (missingGz.length > 0) {
            this.$modal.msgError("存在明细缺少高值/低值标志，请重新从定数选品。");
            return;
          }
          this.form.entryList = this.entryList;
          if (this.form.id != null) {
            updatePurchaseAgg(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              // this.open = false; // 保存后不关闭页面
              this.getList();
            });
          } else {
            addPurchaseAgg(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              // 保存成功后，更新表单ID，以便后续修改
              if (response.data) {
                this.form.id = response.data.id;
                this.form.purchaseBillNo = response.data.purchaseBillNo || this.form.purchaseBillNo;
              }
              // this.open = false; // 保存后不关闭页面
              this.getList();
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id != null ? row.id : this.ids;
      this.$modal.confirm('是否确认删除所选汇总申购数据？').then(() => {
        return delPurchaseAgg(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 汇总申购明细添加按钮操作 */
    handleAddDepPurchaseApplyEntry() {
      let obj = {};
      obj.materialId = null;
      obj.materialCode = "";
      obj.materialName = "";
      obj.materialSpec = "";
      obj.unit = "";
      obj.unitPrice = "";
      obj.qty = "";
      obj.amt = "";
      obj.reason = "";
      obj.supplierName = "";
      obj.brand = "";
      obj.model = "";
      obj.producer = "";
      obj.remark = "";
      this.entryList.push(obj);
    },
    /** 添加耗材行 */
    addMaterialRow() {
      if (!this.form.departmentId) {
        this.$modal.msgWarning("请先选择科室");
        return;
      }
      this.currentRow = null; // 标记为批量添加
      this.DialogComponentShow = true;
    },
    /** 选择耗材 */
    selectMaterial(row) {
      this.currentRow = row;
      this.DialogComponentShow = true;
    },
    /** 清除耗材 */
    clearMaterial(row) {
      row.materialId = null;
      row.materialCode = "";
      row.materialName = "";
      row.materialSpec = "";
      row.unit = "";
      row.unitPrice = "";
      row.brand = "";
      row.supplierName = "";
      row.model = "";
      row.qty = "";
      row.amt = "";
      this.calculateTotalAmount();
    },
    /** 关闭选择耗材弹窗 */
    closeDialog() {
      this.DialogComponentShow = false;
      this.currentRow = null;
    },
    /** 处理选择的耗材数据 */
    selectData(val) {
      let addedCount = 0;
      if (val && val.length > 0) {
        const exist = new Set((this.entryList || []).map(i => buildAggEntryPickKey(i)).filter(Boolean));
        if (this.currentRow) {
          const material = val[0];
          const pickKey = buildAggEntryPickKey({
            materialId: material.materialId != null ? material.materialId : material.id,
            warehouseId: material.warehouseId,
            isGz: material.isGz
          });
          if (pickKey && exist.has(pickKey)) {
            this.$modal.msgWarning("该耗材在该仓库已存在，请勿重复添加");
            this.closeDialog();
            return;
          }
          fillAggEntryFromFixedNumber(this.currentRow, material);
          addedCount = 1;
        } else {
          let skip = 0;
          val.forEach(material => {
            if (!material) {
              skip++;
              return;
            }
            const pickKey = buildAggEntryPickKey({
              materialId: material.materialId != null ? material.materialId : material.id,
              warehouseId: material.warehouseId,
              isGz: material.isGz
            });
            if (!pickKey || exist.has(pickKey)) {
              skip++;
              return;
            }
            const obj = {};
            fillAggEntryFromFixedNumber(obj, material);
            this.entryList.push(obj);
            exist.add(pickKey);
            addedCount++;
          });
          if (skip > 0) {
            this.$modal.msgWarning(`已自动过滤 ${skip} 条重复明细`);
          }
        }
      }
      if (addedCount > 0) {
        this.debouncedAutoSavePurchase();
      }
      this.closeDialog();
    },
    // 新增明细后防抖自动保存草稿，避免频繁请求
    debouncedAutoSavePurchase() {
      if (this.purchaseAutoSaveTimer) {
        clearTimeout(this.purchaseAutoSaveTimer);
      }
      this.purchaseAutoSaveTimer = setTimeout(() => {
        this.purchaseAutoSaveTimer = null;
        this.savePurchaseDraftSilently();
      }, 500);
    },
    // 汇总申购静默保存（不关闭页面，不弹成功提示）
    savePurchaseDraftSilently() {
      if (!this.open || !this.action || this.purchaseDraftSaving) {
        return;
      }
      if (this.form.id != null && !this.isEditablePurchase(this.form)) {
        return;
      }
      const list = (this.entryList || []).filter(item => item && item.materialId);
      if (!list.length || !this.form.departmentId) {
        return;
      }
          if (list.some(item => !item.warehouseId)) {
            return;
          }
          if (list.some(item => !item.isGz)) {
            return;
          }
      normalizeBillMaterialLineQtyDefaultOne(this.entryList);
      this.calculateTotalAmount();
      this.purchaseDraftSaving = true;
      this.form.entryList = this.entryList;
      const ax = { headers: { repeatSubmit: false, hideError: true } };
      const done = () => {
        this.purchaseDraftSaving = false;
      };
      if (this.form.id != null) {
        updatePurchaseAgg(this.form, ax).then(() => {}).catch(() => {}).finally(done);
      } else {
        addPurchaseAgg(this.form, ax).then((response) => {
          if (response && response.data) {
            if (response.data.id) {
              this.form.id = response.data.id;
            }
            if (response.data.purchaseBillNo) {
              this.form.purchaseBillNo = response.data.purchaseBillNo;
            }
            if (this.title === "添加汇总申购") {
              this.title = "修改汇总申购";
            }
          }
        }).catch(() => {}).finally(done);
      }
    },
    /** 设置紧急程度文本显示 */
    setUrgencyLevelText(urgencyLevel) {
      if (urgencyLevel !== null && urgencyLevel !== undefined) {
        const dict = this.dict.type.urgency_level.find(d => d.value == urgencyLevel || d.value === String(urgencyLevel));
        this.urgencyLevelText = dict ? dict.label : '--';
      } else {
        this.urgencyLevelText = '--';
      }
    },
    /** 汇总申购明细删除按钮操作 */
    handleDeleteDepPurchaseApplyEntry() {
      if (this.checkedDepPurchaseApplyEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的汇总申购明细数据");
      } else {
        const entryList = this.entryList;
        const checkedDepPurchaseApplyEntry = this.checkedDepPurchaseApplyEntry;
        this.entryList = entryList.filter(function(item) {
          return checkedDepPurchaseApplyEntry.indexOf(item.index) == -1
        });
        this.calculateTotalAmount();
      }
    },
    /** 删除明细行 */
    handleDeleteDetailRow(index) {
      this.entryList.splice(index, 1);
      this.calculateTotalAmount();
    },
    /** 复选框选中数据 */
    handleDepPurchaseApplyEntrySelectionChange(selection) {
      this.checkedDepPurchaseApplyEntry = (selection || []).map(item => item.index);
      const map = {};
      (selection || []).forEach((row, idx) => {
        const key = row.index != null ? row.index : idx + 1;
        map[key] = true;
      });
      this.detailSelectedRowMap = map;
    },
    /** 单据列表行：导出该单明细 */
    handleExportRowDetail(row) {
      if (!row || !row.id) {
        return
      }
      this.download('department/purchaseAgg/export', {
        ...this.buildExportQueryParams(),
        exportBillIds: String(row.id)
      }, `purchase_agg_${row.purchaseBillNo || row.id}_${new Date().getTime()}.xlsx`)
    },
    /** 导出按钮操作（导出勾选单据明细） */
    async handleExport() {
      const urgencyDict = (this.dict && this.dict.type && this.dict.type.urgency_level) || []
      const statusDict = (this.dict && this.dict.type && this.dict.type.purchase_status) || []
      const idSet = this.ids && this.ids.length ? new Set(this.ids.map(id => String(id))) : null
      const query = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(query);

      const dictLabel = (options, value) => {
        const v = value == null ? '' : String(value)
        const hit = (options || []).find(d => String(d.value) === v)
        return hit ? hit.label : v
      }
      const fmtDate = (v) => {
        if (!v) return ''
        const d = new Date(v)
        if (Number.isNaN(d.getTime())) return v
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${day}`
      }

      try {
        const result = await runConfiguredTableExport({
          reportTitle: '汇总申购',
          dateRangeKeys: { start: 'beginDate', end: 'endDate' },
          query: query,
          pageSize: 500,
          mode: 'all',
          fetchPage: (params) => listPurchaseAgg(params),
          rowFilter: idSet ? (row) => row && idSet.has(String(row.id)) : null,
          sheetName: '汇总申购',
          summaryRow: ({ rawRows, headers }) => {
            const row = {}
            headers.forEach((h) => { row[h] = '' })
            row['申购单号'] = '合计'
            const sum = (rawRows || []).reduce((s, r) => {
              const n = Number(r && r.totalAmount)
              return s + (Number.isFinite(n) ? n : 0)
            }, 0)
            row['总金额'] = sum > 0 ? `¥${this.formatAmount(sum)}` : '--'
            return row
          },
          columns: [
            {
              label: '序号',
              valueGetter: (_, index) => index + 1
            },
            { label: '申购单号', prop: 'purchaseBillNo' },
            {
              label: '制单日期',
              valueGetter: (row) => fmtDate(row && row.purchaseBillDate)
            },
            { label: '科室', prop: 'department.name' },
            {
              label: '拆分状态',
              valueGetter: (row) => (row && row.splitStatus == 1 ? '已拆分' : '未拆分')
            },
            { label: '制单人', prop: 'user.userName' },
            {
              label: '申购状态',
              valueGetter: (row) => {
                const s = row && row.purchaseBillStatus
                if (String(s) === '1') return '未审核'
                return dictLabel(statusDict, s)
              }
            },
            {
              label: '紧急程度',
              valueGetter: (row) => dictLabel(urgencyDict, row && row.urgencyLevel)
            },
            {
              label: '总金额',
              valueGetter: (row) => {
                const n = Number(row && row.totalAmount)
                return Number.isFinite(n) && n > 0 ? `¥${this.formatAmount(n)}` : '--'
              }
            },
            {
              label: '期望到货日期',
              valueGetter: (row) => fmtDate(row && row.expectedDeliveryDate)
            },
            { label: '备注', prop: 'remark' }
          ]
        })
        if (idSet && result.rowCount === 0) {
          this.$modal.msgWarning('当前筛选条件下未找到勾选单据')
          return
        }
        this.$modal.msgSuccess(`已导出 ${result.rowCount} 条`)
      } catch (e) {
        this.$modal.msgWarning(e && e.message ? e.message : '导出失败')
      }
    },
    buildExportQueryParams() {
      return { ...this.queryParams };
    }
  }
};
</script>

<style scoped>
@import '../../caigou/jihua/styles/plan-modal-common.scss';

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
  overflow: hidden;
  box-sizing: border-box;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow-x: hidden;
  /* 与科室申领一致：弹窗白底自身不滚动，只在明细表 body 内滚动 */
  overflow-y: hidden;
  display: flex;
  flex-direction: column;
  padding-bottom: 16px;
  box-sizing: border-box;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  min-height: 40px;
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

::v-deep .local-modal-content .el-form{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 6px 20px 12px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
}

::v-deep .local-modal-content.apply-modal-root-content .el-form{
  padding: 8px 0 8px !important;
  overflow: visible;
  box-sizing: border-box;
}

::v-deep .local-modal-content.apply-modal-root-content .modal-header{
  padding: 6px 8px;
}

::v-deep .local-modal-content.apply-modal-root-content{
  padding-bottom: 8px;
}

/* 弹窗内三块区域：与到货验收 apply-modal 一致 */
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

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-date-editor{
  width: 100% !important;
  max-width: 100% !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row.apply-modal-row-third.el-row{
  flex-wrap: nowrap;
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
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item.apply-modal-label-required .el-form-item__label,
::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label{
  color: #f56c6c !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before{
  content: none !important;
  display: none !important;
  margin-right: 0 !important;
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

/* 备注跟在审核日期后：与科室申领一致 */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark {
  flex: 0 0 auto !important;
  min-width: 0;
  max-width: 280px !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark .el-form-item__content {
  flex: 0 0 auto !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark .el-input {
  width: 220px !important;
  max-width: 220px !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content{
  max-width: 162px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-input{
  width: 162px !important;
  max-width: 162px !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-billno ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 弹窗内明细表区：与到货验收 apply-modal 一致 */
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

::v-deep .local-modal-content .apply-modal-toolbar{
  flex-shrink: 0;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

::v-deep .local-modal-content .apply-modal-detail-title{
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

::v-deep .local-modal-content .apply-modal-table-panel .table-wrapper{
  margin-top: 0 !important;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  padding-bottom: 0;
}

::v-deep .local-modal-content .modal-detail-section .table-wrapper{
  margin-top: 0;
  overflow: hidden;
}

/* 明细表行高：与科室申领/到货验收一致 */
::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep tbody td.el-table__cell {
  padding: 4px 0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 28px;
  white-space: nowrap !important;
  min-height: 28px;
  box-sizing: border-box;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep thead th.el-table__cell {
  padding: 6px 0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep .el-input--small .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  padding: 0 6px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel > .el-row{
  margin-bottom: 8px !important;
}

::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel > .el-row:last-child{
  margin-bottom: 0 !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-input,
::v-deep .local-modal-content .modal-form-compact .el-select,
::v-deep .local-modal-content .modal-form-compact .el-date-picker{
  width: 140px;
  max-width: 140px;
}

::v-deep .local-modal-content .modal-form-compact .form-item-header-billno .el-input{
  width: 162px !important;
  max-width: 162px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__icon{
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-select .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor.el-input{
  height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

::v-deep .local-modal-content .modal-form-compact .form-item-urgency .el-form-item__content {
  white-space: nowrap;
}

::v-deep .local-modal-content .modal-form-compact .form-item-urgency .el-form-item__label:before {
  display: none !important;
  content: '' !important;
}

::v-deep .local-modal-content .modal-form-compact .form-item-urgency .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

::v-deep .local-modal-content.apply-modal-root-content {
  min-height: 0 !important;
  max-height: 100% !important;
  height: 100% !important;
}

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

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table .el-table__fixed .el-table__fixed-footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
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

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  padding-bottom: 0 !important;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter, .modal-fade-leave-to {
  opacity: 0;
}

.modal-zoom-enter-active, .modal-zoom-leave-active {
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
</style>

<style>
/* 列表样式见 department-apply-list-align.scss；以下为弹窗特例 */
.app-container.d-purchase-agg-page.is-modal-open {
  height: calc(100vh - 84px) !important;
  max-height: calc(100vh - 84px) !important;
  min-height: 0 !important;
  overflow: hidden !important;
  padding-top: 8px !important;
  padding-bottom: 0 !important;
  box-sizing: border-box !important;
}

.app-container.d-purchase-agg-page.is-modal-open > .el-table,
.app-container.d-purchase-agg-page.is-modal-open .pagination-bottom-wrap,
.app-container.d-purchase-agg-page.is-modal-open .apply-table-panel {
  display: none;
}

.app-container.d-purchase-agg-page .local-modal-mask {
  left: -8px;
  right: -8px;
  width: auto;
  position: absolute;
  overflow: hidden;
}

.app-container.d-purchase-agg-page .apply-main-table thead th.col-expected-delivery-header .cell {
  white-space: nowrap !important;
}

.app-container.d-purchase-agg-page .local-modal-content.apply-modal-root-content {
  position: relative;
  overflow: hidden;
}

/* 选择耗材（仓库定数）嵌套层：对齐 RK-添加明细 */
.app-container.d-purchase-agg-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested {
  position: absolute;
  left: 0;
  right: -8px;
  top: 0;
  bottom: 0;
  width: auto;
  box-sizing: border-box;
  z-index: 3100;
}

.app-container.d-purchase-agg-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-header {
  padding: 6px 8px !important;
  background: #EBEEF5 !important;
  min-height: 40px !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.app-container.d-purchase-agg-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

html body .app-container.d-purchase-agg-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .local-modal-content.material-filter-modal--nested.apply-inbound-nested-modal {
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
}

.app-container.d-purchase-agg-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.app-container.d-purchase-agg-page .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-container.d-purchase-agg-page .apply-inbound-nested-modal .apply-modal-toolbar.list-toolbar {
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

.app-container.d-purchase-agg-page .apply-inbound-nested-modal .material-filter-form > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 40px;
}

.app-container.d-purchase-agg-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

/* 弹窗内查询区：list-page 卡片容器 form-fields-container list-query-panel（与到货验收一致） */
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel.list-query-panel,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel.form-fields-container {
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

.app-container.d-purchase-agg-page .local-modal-content .list-query-panel.apply-modal-query-panel > .el-row,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel > .apply-modal-form-row.el-row {
  margin-bottom: 8px;
}

.app-container.d-purchase-agg-page .local-modal-content .list-query-panel.apply-modal-query-panel > .el-row:last-child,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel > .apply-modal-form-row.el-row:last-child {
  margin-bottom: 0;
}

/* 表头区：inline-flex 保证标签与输入框同一行（与到货验收一致） */
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 32px;
  height: 32px;
  font-size: 13px;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 32px;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .delivery-ref-form-item .el-form-item__label,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .apply-modal-row-third .detail-scan-form-item .el-form-item__label {
  white-space: nowrap;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label {
  color: #f56c6c !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before {
  content: none !important;
  display: none !important;
}

/* 弹窗内表头输入：与科室申领一致 32px */
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-input,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-select,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-select .el-input,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-date-editor {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-input__inner,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-select .el-input__inner,
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-query-panel .el-date-editor .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
  font-size: 13px !important;
  box-sizing: border-box !important;
  border-color: #e2e8f0 !important;
  border-radius: 6px !important;
}

/* 顶部金额：标签与数字均为红色 */
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-header-amount .el-form-item__label {
  color: #f56c6c !important;
}
.app-container.d-purchase-agg-page .local-modal-content .apply-modal-header-amount .el-input__inner {
  color: #f56c6c !important;
  font-weight: 600;
  -webkit-text-fill-color: #f56c6c !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-detail-title {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-toolbar.list-toolbar {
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
  box-sizing: border-box !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-toolbar.list-toolbar .list-toolbar-left {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-table-panel {
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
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

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-table-panel > .table-wrapper > .apply-detail-table {
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-modal-table-panel > .table-wrapper {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-bottom: none;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell {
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

/* 数量列输入框随列宽缩放 */
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table td.apply-qty-col .cell {
  overflow: visible;
}
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .apply-detail-qty-input,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .apply-detail-qty-input.el-input {
  width: 100% !important;
  max-width: 100% !important;
  display: block;
}
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .apply-detail-qty-input .el-input__inner {
  width: 100% !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
  white-space: nowrap !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body .cell {
  white-space: nowrap !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  z-index: 2;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__bar.is-vertical {
  width: 8px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}

/* 明细表体行高：对齐到货验收（padding 4px + 内容区 28px，等同 small 输入框行） */
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell {
  padding: 4px 0 !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table tbody td {
  vertical-align: middle;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 28px !important;
  min-height: 28px !important;
  box-sizing: border-box;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table.el-table {
  position: relative;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr > td,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr > td .cell {
  transition: none !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td .cell,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-select-col,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr:hover > td,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td .cell,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr.apply-row-selected > td,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr.apply-row-selected > td {
  background-color: #B8DAFF !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection {
  background-color: #A0CBFF !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table .el-table__footer-wrapper,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table .el-table__fixed .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper {
  background-color: #f1f5f9 !important;
  border-bottom: none !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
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

.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
.app-container.d-purchase-agg-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table th.apply-select-col,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table td.apply-select-col,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table th.el-table-column--selection,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table td.apply-select-col,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table td.el-table-column--selection {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table th.apply-select-col,
.app-container.d-purchase-agg-page .local-modal-content .apply-detail-table th.el-table-column--selection {
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

/* 引用模板-SG：嵌套在编辑弹窗白框内（与选耗材嵌套同级） */
.app-container.d-purchase-agg-page .apply-modal-root-content > .local-modal-mask.template-dialog-mask.template-dialog-mask--nested {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  top: 0 !important;
  bottom: 0 !important;
  width: auto !important;
  height: auto !important;
  z-index: 3150 !important;
  padding: 0 !important;
  margin: 0 !important;
  align-items: stretch !important;
  justify-content: stretch !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border-radius: 6px;
  overflow: hidden;
}

.app-container.d-purchase-agg-page .apply-modal-root-content > .local-modal-mask.template-dialog-mask.template-dialog-mask--nested > .local-modal-content.template-dialog-content {
  min-height: 0 !important;
  height: 100% !important;
  max-width: 100% !important;
  width: 100% !important;
  max-height: 100% !important;
  margin: 0 !important;
  border-radius: 6px !important;
  box-shadow: none !important;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  padding-bottom: 0 !important;
}

/* 维护模板名称：始终在最上层（盖过引用模板-SG / 插入明细） */
.purchase-template-name-dialog {
  z-index: 5000 !important;
}

.app-container.d-purchase-agg-page .template-dialog-content .close-btn.template-close-btn:hover,
.app-container.d-purchase-agg-page .template-dialog-content .close-btn.template-close-btn:focus {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

/* 往当前模板插入明细：嵌套在引用模板-SG 白底内 */
.app-container.d-purchase-agg-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  top: 0 !important;
  bottom: 0 !important;
  width: auto !important;
  height: auto !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  background: #fff !important;
  box-sizing: border-box;
  z-index: 3200;
  overflow: hidden;
  border-radius: 6px;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

.app-container.d-purchase-agg-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask .modal-header {
  padding: 6px 8px !important;
  background: #EBEEF5 !important;
  min-height: 40px !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.app-container.d-purchase-agg-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

html body .app-container.d-purchase-agg-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask > .local-modal-content.material-filter-modal--nested.apply-inbound-nested-modal {
  width: 100% !important;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  border-radius: 6px !important;
  box-shadow: none !important;
}

.app-container.d-purchase-agg-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask > .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.app-container.d-purchase-agg-page .template-dialog-content .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff !important;
  box-sizing: border-box !important;
}

.app-container.d-purchase-agg-page .template-dialog-content .apply-inbound-nested-modal .material-filter-form > .apply-modal-query-panel {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding: 12px 8px !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
  background: #fff !important;
}

.app-container.d-purchase-agg-page .template-dialog-content .apply-inbound-nested-modal .apply-modal-toolbar.list-toolbar {
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

.app-container.d-purchase-agg-page .template-dialog-content .apply-inbound-nested-modal .material-filter-form > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

.app-container.d-purchase-agg-page .template-dialog-content .apply-inbound-nested-modal .apply-main-table .el-table__body tr.apply-row-selected > td {
  background-color: #A0CBFF !important;
}

/* 底部合计：标签灰，金额数字红 */
html body .app-container.d-purchase-agg-page .apply-pagination-wrap .pagination-summary {
  color: #606266;
}
html body .app-container.d-purchase-agg-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.d-purchase-agg-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}
html body .app-container.d-purchase-agg-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}

/* 明细框「科室 / 总金额」表头色（须压过共享表头 #334155） */
html body .app-container.d-purchase-agg-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.d-purchase-agg-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.d-purchase-agg-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.d-purchase-agg-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.d-purchase-agg-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.d-purchase-agg-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}
</style>

