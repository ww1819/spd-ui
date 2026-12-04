<template>
  <div class="app-container list-page outWarehouse-apply-page" :class="{ 'is-modal-open': open }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.billNo"
                      placeholder="出库单号"
                      clearable
              class="apply-query-input apply-query-field"
                      @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectDepartment v-model="queryParams.departmentId" />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" :excludeWarehouseType="['高值', '设备']" placeholder="仓库"/>
            </div>
            <el-input
              v-model="queryParams.refBillNo"
              placeholder="引用单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
        </el-col>
      </el-row>

      <el-row :gutter="16" class="query-row-second">
        <el-col :span="24" class="query-row-second-inner">
          <el-form-item class="query-date-range-form-item query-item-inline">
              <el-radio-group v-model="queryParams.dateQueryType" size="small" class="apply-date-type-group">
              <el-radio-button label="bill">制单日期</el-radio-button>
              <el-radio-button label="audit">审核日期</el-radio-button>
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
          <el-form-item prop="billStatus" class="query-item-inline query-item-status">
            <el-select v-model="queryParams.billStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
              <el-option v-for="dict in dict.type.biz_status"
                         :key="dict.value"
                         :label="dict.label"
                         :value="dict.value"
                         v-if="dict.label !== '待审核'"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="被引用状态" label-width="88px" class="query-item-inline query-item-doc-ref">
              <el-select v-model="queryParams.params.docRefStatus" clearable placeholder="全部" class="apply-query-field">
              <el-option v-for="o in docRefStatusOptions" :key="o.value" :label="o.label" :value="o.value" />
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
          v-hasPermi="['outWarehouse:apply:add']"
        >新增</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['outWarehouse:apply:export']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="warehouseList" class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleMainRowDblclick"
              :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
      <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="apply-index-col" />
      <el-table-column label="出库单号" align="left" header-align="center" prop="billNo" width="160" show-overflow-tooltip resizable sortable class-name="apply-col-billno" label-class-name="apply-col-billno">
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.billNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="仓库" align="left" header-align="center" prop="warehouse.name" width="110" show-overflow-tooltip resizable sortable class-name="apply-col-warehouse" label-class-name="apply-col-warehouse list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'warehouse.name')" />
      <el-table-column label="科室" align="left" header-align="center" prop="department.name" width="160" show-overflow-tooltip resizable sortable class-name="apply-col-dept" label-class-name="apply-col-dept list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'department.name')" />
      <el-table-column label="制单人" align="center" prop="creater.nickName" width="90" show-overflow-tooltip resizable />
      <el-table-column label="金额" align="center" prop="totalAmount" width="110" show-overflow-tooltip resizable sortable label-class-name="list-th-accent">
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency}}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="制单日期" align="center" prop="billDate" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="billStatus" width="100" min-width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.biz_status" :value="scope.row.billStatus"/>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" prop="auditPerson.nickName" width="90" show-overflow-tooltip resizable />
      <el-table-column label="审核日期" align="center" prop="auditDate" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span v-if="scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="打印状态" align="center" width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.printDate" type="success" size="small">已打印</el-tag>
          <el-tag v-else type="info" size="small">未打印</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="打印人" align="center" prop="printPerson" width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ scope.row.printPerson || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="打印日期" align="center" prop="printDate" width="160" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span v-if="scope.row.printDate">{{ parseTime(scope.row.printDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="引用单号" align="center" width="160" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ scope.row.refBillNo || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="被引用" align="center" prop="docRefStatus" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.docRefStatus === 'NONE'" type="info" size="mini">未引用</el-tag>
          <el-tag v-else-if="scope.row.docRefStatus === 'PARTIAL'" type="warning" size="mini">部分引用</el-tag>
          <el-tag v-else-if="scope.row.docRefStatus === 'FULL'" type="success" size="mini">全部引用</el-tag>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip resizable />
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="230">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-printer"
              @click="handlePrint(scope.row,true)"
              v-if="scope.row.billStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >打印</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-download"
              @click="handleExportRowPickList(scope.row)"
              v-hasPermi="['outWarehouse:apply:export']"
              style="padding: 0 5px; margin: 0;"
            >导出</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              
              @click="handleUpdate(scope.row)"
              v-hasPermi="['outWarehouse:apply:edit']"
              v-if="scope.row.billStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['outWarehouse:apply:remove']"
              v-if="scope.row.billStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-document"
              @click="handleShowEntryChangeLog(scope.row)"
              v-hasPermi="['outWarehouse:apply:query']"
              v-if="scope.row.billStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >变更记录</el-button>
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
        <span class="summary-text">总金额:</span>
        <span class="summary-amt">{{ listTotalAmtFormatted }}</span>
        <span class="summary-text">，当前页金额:</span>
        <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        :pager-count="7"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 方案 A：常驻挂载 + v-show，关窗先藏再异步 reset；key 用于弹窗内新增单据原地重挂 -->
    <OutWarehouseApplyEditDialog
      v-if="editDialogMounted"
      v-show="open"
      :key="editDialogKey"
    />

    <!-- 3、使用组件 -->
    <SelectInventory
      v-if="DialogComponentShow"
      :DialogComponentShow="DialogComponentShow"
      modal-title="CK-添加明细"
      :warehouseValue="warehouseValue"
      :lockedMaterialId="inventoryLockedMaterialId"
      :ignoreSelectedDetailRowIndex="inventoryPickRowIndex"
      :selectedDetails="stkIoBillEntryList"
      :exclude-zero-qty="true"
      :aggregate-by-material="true"
      @closeDialog="closeDialog"
      @selectData="selectData"
    ></SelectInventory>

    <SelectRkApply
      v-if="DialogRkApplyComponentShow"
      :DialogComponentShow="DialogRkApplyComponentShow"
      :departmentValue="departmentValue"
      :warehouseValue="warehouseValue"
      doc-ref-type="RK_TO_CK"
      @closeDialog="closeRkApplyDialog"
      @selectData="selectRkApplyData"
    >

    </SelectRkApply>

    <OutWarehouseApplyDeptDialog v-if="rkOutDeptDialogVisible" />
    <OutWarehouseApplyPrintDialog v-if="modalObj.show" />
    <OutWarehouseApplyChangeLogDialog v-if="entryChangeLogDialog.visible" />
    <OutWarehouseApplyJsonDialog v-if="jsonViewer.visible" />
  </div>
</template>

<script>
import {
  listOutWarehouse,
  getOutWarehouse,
  delOutWarehouse,
  addOutWarehouse,
  updateOutWarehouse,
  auditOutWarehouse,
  listCTKWarehouse,
  createCkEntriesByRkApply, createCkEntriesByWhApply, createCkEntriesByDepPurchaseApply, listEntryChangeLog,
  getOutWarehouseMaterialStockQty,
  recordOutWarehousePrint
} from "@/api/warehouse/outWarehouse";
import { fetchStockQtyMapBatched } from '@/views/caigou/jihua/utils/planEntryUtils';
import { getInWarehouse } from "@/api/warehouse/warehouse";
import { listInventoryPick, listInventoryMaterialAll } from "@/api/warehouse/inventory";
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectDepartment from '@/components/SelectModel/SelectDepartment';
import SelectInventory from '@/components/SelectModel/SelectInventory';
import SelectRkApply from "@/components/SelectModel/SelectRkApply";
import { buildOutboundPrintRowFromDetail } from '@/views/warehouse/print/outboundPrintRow'
import {STOCK_OUT_TEMPLATE} from '@/utils/printData'
import { assertBillHasEntries, assertBillMaterialLinesQtyNotZero, assertBillEntriesForAudit } from '@/utils/billEntryValidate'
import { DOC_REF_STATUS_OPTIONS } from '@/utils/docRefStatus'
import { collectCkThScopeErrors } from '@/utils/auditBillScopeValidate'
import { ZQ_TCM_TENANT } from '@/utils/msunHis'
import {
  cloneStkOutEntryForDuplicate,
  cloneDocRefRowForDuplicate
} from '@/utils/outWarehouseBillRow'

export default {
  name: "Apply",
  dicts: ['biz_status','bill_type','way_status'],
  components: {
    SelectWarehouse,
    SelectDepartment,
    SelectInventory,
    SelectRkApply,
    OutWarehouseApplyEditDialog: () => import('./components/OutWarehouseApplyEditDialog'),
    OutWarehouseApplyDeptDialog: () => import('./components/OutWarehouseApplyDeptDialog'),
    OutWarehouseApplyPrintDialog: () => import('./components/OutWarehouseApplyPrintDialog'),
    OutWarehouseApplyChangeLogDialog: () => import('./components/OutWarehouseApplyChangeLogDialog'),
    OutWarehouseApplyJsonDialog: () => import('./components/OutWarehouseApplyJsonDialog')
  },
  data() {
    return {
      docRefStatusOptions: DOC_REF_STATUS_OPTIONS,
      // 遮罩层
      loading: true,
      DialogComponentShow: false,
      DialogDApplyComponentShow: false,
      DialogDepPurchaseApplyComponentShow: false,
      DialogRkApplyComponentShow: false,
      warehouseValue: "",
      departmentValue: "",
      /** 引用入库单后，入库单无申请科室时选择出库科室 */
      rkOutDeptDialogVisible: false,
      rkOutDeptTempId: null,
      rkOutDeptMissingHint: false,
      /** 入库单申请科室为空时，先选科室再调 createCkEntriesByRkApply */
      pendingRkApplyIdForCk: null,
      /** 明细「选批次」：非 null 时确定表示合并到该行而非追加 */
      inventoryPickRowIndex: null,
      inventoryLockedMaterialId: null,
      fifoAllocating: false,
      isShow: true,
      modalObj: {
        show: false,
        title: '选择打印方式',
        width: '520px',
        component: null,
        form: {
          value: null,
          row: null,
          printOrientation: 'landscape',
          paperType: 'third-split'
        },
        ok: () => {
        },
        cancel: () => {
        }
      },
      // 打印数据（用于隐藏的打印组件）
      // 选中数组
      ids: [],
      selectedRowMap: {},
      // 子表选中数据
      checkedStkIoBillEntry: [],
      detailSelectedRowMap: {},
      detailSelectionTick: 0,
      detailSummaryTick: 0,
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      /** 列表全量合计（后端 totalInfo） */
      totalInfo: {
        totalAmt: 0
      },
      mainTableHeight: 400,
      /** 弹窗明细表高度（按剩余空间测量，与到货验收观感一致） */
      detailTableHeightPx: null,
      // 出库表格数据
      warehouseList: [],
      selectRow: [],
      // 出库明细表格数据
      stkIoBillEntryList: [],
      /** 保存中：防连点并发导致明细翻倍 */
      submitLoading: false,
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      /** 弹窗实例 key：新增单据时原地重挂，避免仍停在「查看出库」 */
      editDialogKey: 0,
      //是否显示
      action: true,
      entryChangeLogDialog: {
        visible: false,
        loading: false,
        list: []
      },
      jsonViewer: {
        visible: false,
        title: '',
        content: ''
      },
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        refBillNo: null,
        materialId: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        sortScene: 'apply',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
        params: {}
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        warehouseId: [
          { required: true, message: "仓库ID不能为空", trigger: "blur" }
        ],
        departmentId: [
          { required: true, message: "科室ID不能为空", trigger: "blur" }
        ],
      },
      _lastSidebarNavTick: null
    };
  },
  computed: {
    /** 列表全量总金额（后端合计） */
    listTotalAmtFormatted() {
      const v = this.totalInfo && this.totalInfo.totalAmt != null ? this.totalInfo.totalAmt : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    /** 当前页金额合计 */
    pageTotalAmtFormatted() {
      const list = this.warehouseList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    showPrintOrientation() {
      const m = this.modalObj
      if (!m || !m.form) return false
      return m.component === 'window-print-preview'
        || (m.component === 'print-type' && Number(m.form.value) === 2)
    },
    showPrintContent() {
      const m = this.modalObj
      if (!m || !m.form) return false
      return Number(m.form.value) === 2 || m.component === 'window-print-preview'
    },
    /** 与到货验收「添加入库」弹窗明细表高度一致；优先用实测剩余高度 */
    detailTableHeight() {
      if (this.detailTableHeightPx != null && this.detailTableHeightPx > 0) {
        return this.detailTableHeightPx;
      }
      return 'max(240px, calc(100vh - 360px))';
    },
    /** 枣强县中医院：出库申请弹窗内可直接审核（其他租户仍走出库审核菜单） */
    isZqTenant() {
      const cid = this.$store.getters.customerId;
      return cid != null && String(cid).trim() === ZQ_TCM_TENANT;
    },
    /** 制单日期 */
    billDateText() {
      if (!this.form || !this.form.billDate) {
        return '—';
      }
      return this.parseTime(this.form.billDate, '{y}-{m}-{d}') || '—';
    },
    /** 审核人 */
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
    /** 审核日期 */
    auditorDateText() {
      if (!this.form || !this.form.auditDate) {
        return '—';
      }
      return this.parseTime(this.form.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') || '—';
    }
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数，先让查询区/工具栏/表格壳完成首屏绘制
    this.applyRouteRefBillQuery()
  },
  mounted() {
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    // 下一帧再请求列表，保证页面壳先可见（表格本身 v-loading）
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList(true);
      });
    });
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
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
    '$route.query.refBillNo'(val) {
      if (val) {
        this.queryParams.refBillNo = String(val)
        this.queryParams.beginDate = null
        this.queryParams.endDate = null
        this.queryParams.pageNum = 1
        this.getList()
      }
    },
    open(val) {
      if (val) {
        this.$nextTick(() => {
          this.refreshEntryStockQty();
          this.scheduleDetailTableHeightRefresh();
        });
      } else {
        this.detailSelectedRowMap = {};
        this.detailTableHeightPx = null;
      }
    },
    'form.warehouseId'(val, oldVal) {
      if (!this.open || val == null || val === '' || val === oldVal) {
        return
      }
      this.refreshEntryStockQty()
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/OutWarehouseApplyEditDialog').catch(() => {});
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
        this.updateDetailTableHeight();
      }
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
    scheduleDetailTableHeightRefresh() {
      const run = () => this.updateDetailTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 280].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    /** 按弹窗明细区剩余高度铺满，避免与到货验收明细框高度偏差 */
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
      this.$nextTick(() => {
        const host = this.$children && this.$children.find(c => c.$refs && c.$refs.stkIoBillEntry);
        const table = (host && host.$refs.stkIoBillEntry) || null;
        if (table && typeof table.doLayout === 'function') {
          table.doLayout();
        }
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
      this.resetPageFromSidebar();
    },
    resetPageFromSidebar() {
      this.DialogComponentShow = false;
      this.DialogDApplyComponentShow = false;
      this.DialogDepPurchaseApplyComponentShow = false;
      this.DialogRkApplyComponentShow = false;
      this.rkOutDeptDialogVisible = false;
      this.modalObj.show = false;
      this.entryChangeLogDialog.visible = false;
      this.jsonViewer.visible = false;
      this.open = false;
      this.action = true;
      this.reset();
      this.queryParams.pageNum = 1;
      this.getList(true);
    },
    /** 从路由 query 带入引用申领单号（消息提醒双击跳转等） */
    applyRouteRefBillQuery() {
      const ref = this.$route.query && this.$route.query.refBillNo
      if (!ref) return
      this.queryParams.refBillNo = String(ref)
      this.queryParams.beginDate = null
      this.queryParams.endDate = null
      this.queryParams.billNo = null
    },
    formatEntryStockQty(row) {
      if (!row || row.stockQty == null || row.stockQty === '') {
        return '--'
      }
      const n = Number(row.stockQty)
      return Number.isFinite(n) ? n : row.stockQty
    },
    /** 按当前出库仓库刷新明细「库存数量」 */
    refreshEntryStockQty(onlyMaterialIds) {
      const warehouseId = this.form.warehouseId
      const list = this.stkIoBillEntryList || []
      if (!warehouseId || !list.length) {
        return Promise.resolve()
      }
      const materialIds = onlyMaterialIds && onlyMaterialIds.length
        ? [...new Set(onlyMaterialIds.filter((id) => id != null))]
        : [...new Set(list.map((e) => e.materialId).filter((id) => id != null))]
      if (!materialIds.length) {
        return Promise.resolve()
      }
      const idSet = new Set(materialIds.map((id) => String(id)))
      return fetchStockQtyMapBatched(warehouseId, materialIds, getOutWarehouseMaterialStockQty).then((map) => {
        list.forEach((entry) => {
          if (entry.materialId == null || !idSet.has(String(entry.materialId))) {
            return
          }
          const raw = map[String(entry.materialId)] != null
            ? map[String(entry.materialId)]
            : map[entry.materialId]
          const q = raw != null ? Number(raw) : 0
          this.$set(entry, 'stockQty', Number.isFinite(q) ? q : 0)
        })
      }).catch(() => {})
    },
    getStatDate(){
      // 返回前5天 00:00:00
      let myDate = new Date();
      myDate.setDate(myDate.getDate() - 5);
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      return year + "-" + month + "-" + day + " 00:00:00";
    },
    getEndDate(){
      // 返回当天 23:59:59
      let myDate = new Date();
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      return year + "-" + month + "-" + day + " 23:59:59";
    },
    getSummariesWithRefresh(param) {
      void this.detailSummaryTick;
      return this.getSummaries(param);
    },
    refreshDetailSummary() {
      this.detailSummaryTick++;
      this.$nextTick(() => {
        const t = this.$refs.stkIoBillEntry;
        if (t && typeof t.doLayout === 'function') {
          t.doLayout();
        }
      });
    },
    getSummaries(param) {
      const { columns, data } = param;
      const sums = columns.map(() => '');
      const totalQty = (data || []).reduce((prev, item) => {
        const value = Number(item && item.qty);
        return !isNaN(value) ? prev + value : prev;
      }, 0);
      const totalAmt = (data || []).reduce((prev, item) => {
        const value = Number(item && item.amt);
        return !isNaN(value) ? prev + value : prev;
      }, 0);
      let summaryLabelPlaced = false;

      columns.forEach((column, index) => {
        if (column.type === 'selection') {
          sums[index] = '';
          return;
        }
        const prop = column.property;
        if (!summaryLabelPlaced && (prop === 'index' || column.label === '序号')) {
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-label',
            style: { color: '#303133', fontWeight: '600' }
          }, '合计');
          summaryLabelPlaced = true;
          return;
        }
        // 价格列不合计，仅数量 + 金额；数字用 #F53F3F
        if (prop === 'qty') {
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-num',
            style: { color: '#F53F3F', fontWeight: '600' }
          }, this.formatQty(totalQty));
          return;
        }
        if (prop === 'amt') {
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-num',
            style: { color: '#F53F3F', fontWeight: '600' }
          }, this.formatAmount(totalAmt));
          return;
        }
        sums[index] = '';
      });

      if (!isNaN(totalAmt)) {
        this.form.totalAmount = this.toMoneyStorage(totalAmt);
      }
      return sums;
    },
    getTotalSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = '合计';
          return;
        }
        const values = data.map(item => Number(item[column.property]));
        if (column.property === 'totalAmount') {
          const totalAmt = values.reduce((prev, curr) => {
            const value = Number(curr);
            return !isNaN(value) ? prev + value : prev;
          }, 0);
          sums[index] = this.formatAmount(totalAmt);
        }
      });
      return sums;
    },
    /** 查询出库列表；弹窗打开时默认不刷新（顶部标签切回保留当前编辑） */
    getList(allowWhenDialog) {
      if (this.open && !allowWhenDialog) {
        return;
      }
      this.loading = true;
      this.queryParams.billType = "201";
      const queryParams = { ...this.queryParams };
      listOutWarehouse(queryParams).then(response => {
        this.warehouseList = response.rows || [];
        this.total = response.total || 0;
        const ti = response.totalInfo || {};
        const raw = ti.totalAmt != null ? ti.totalAmt
          : (ti.totalCkAmt != null ? ti.totalCkAmt
            : (ti.totalRkAmt != null ? ti.totalRkAmt : 0));
        const amt = Number(raw);
        this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 };
        this.loading = false;
        this.$nextTick(() => {
          this.updateMainTableHeight();
          this.restoreMainPageSelection();
        });
        if ((!Number.isFinite(amt) || amt === 0) && this.total > 0) {
          this.fillListTotalAmtFallback(queryParams);
        }
      }).catch(() => {
        this.loading = false;
        this.$nextTick(() => this.updateMainTableHeight());
      });
    },
    /** 总金额兜底：按当前筛选条件取全量行汇总金额 */
    fillListTotalAmtFallback(queryParams) {
      const pageSize = Math.min(Number(this.total) || 0, 5000);
      if (pageSize <= 0) return;
      listOutWarehouse({ ...queryParams, pageNum: 1, pageSize }).then(res => {
        const rows = (res && res.rows) || [];
        const sum = rows.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
        if (Number.isFinite(sum) && sum !== 0) {
          this.totalInfo = { totalAmt: sum };
        }
      }).catch(() => {});
    },
    resolveChangeLogBillType() {
      return 'STK_IO_BILL_201';
    },
    jsonPreview(value) {
      if (!value) return '-';
      const s = String(value);
      return s.length > 80 ? s.slice(0, 80) + '...' : s;
    },
    prettyJson(value) {
      if (!value) return '';
      try {
        return JSON.stringify(JSON.parse(value), null, 2);
      } catch (e) {
        return String(value);
      }
    },
    showJsonDetail(title, value) {
      this.jsonViewer.title = title;
      this.jsonViewer.content = this.prettyJson(value);
      this.jsonViewer.visible = true;
    },
    handleShowEntryChangeLog(row) {
      const billId = row && row.id ? row.id : this.form.id;
      if (!billId) {
        this.$message.warning('请先保存单据后再查看变更记录');
        return;
      }
      this.entryChangeLogDialog.visible = true;
      this.entryChangeLogDialog.loading = true;
      listEntryChangeLog(this.resolveChangeLogBillType(), billId).then(res => {
        this.entryChangeLogDialog.list = (res && res.data) ? res.data : [];
      }).finally(() => {
        this.entryChangeLogDialog.loading = false;
      });
    },
    nameBtn() {
      if (!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      if (!this.form.departmentId) {
        this.$message({ message: '请先选择科室', type: 'warning' })
        return
      }
      if (!this.assertOutboundDepartmentEnabled(this.form.departmentId)) {
        return
      }

      this.inventoryPickRowIndex = null
      this.inventoryLockedMaterialId = null
      //打开“弹窗组件”
      this.DialogComponentShow = true
      this.warehouseValue = this.form.warehouseId;
    },
    /** 出库弹窗：科室停用不可选 */
    handleFormDepartmentChange(deptId, dept) {
      if (deptId == null || deptId === '') {
        return;
      }
      const hit = dept || (this.$refs.formDepartmentSelect && this.$refs.formDepartmentSelect.getDepartmentById(deptId));
      if (this.isDepartmentStatusDisabled(hit)) {
        this.$message.warning('该科室已经停用请核对！');
        this.$nextTick(() => {
          this.form.departmentId = null;
        });
      }
    },
    isDepartmentStatusDisabled(dept) {
      if (!dept) {
        const sel = this.$refs.formDepartmentSelect;
        return !!(sel && sel.isDepartmentDisabled && sel.isDepartmentDisabled(this.form.departmentId));
      }
      const s = dept.status;
      if (s == null || s === '') return false;
      return String(s) === '2';
    },
    /** 返回 true 表示可继续出库；停用则提示并返回 false */
    assertOutboundDepartmentEnabled(deptId) {
      if (deptId == null || deptId === '') {
        return true;
      }
      const sel = this.$refs.formDepartmentSelect;
      const disabled = sel && sel.isDepartmentDisabled
        ? sel.isDepartmentDisabled(deptId)
        : this.isDepartmentStatusDisabled(sel && sel.getDepartmentById ? sel.getDepartmentById(deptId) : null);
      if (disabled) {
        this.$message.warning('该科室已经停用请核对！');
        return false;
      }
      return true;
    },
    openPickBatchForRow(rowIndex) {
      if (!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      const row = this.stkIoBillEntryList[rowIndex]
      const mid =
        row && row.materialId != null && String(row.materialId).trim() !== ''
          ? row.materialId
          : row && row.material && row.material.id != null
            ? row.material.id
            : null
      if (!row || mid == null || String(mid).trim() === '') {
        this.$message({ message: '该行缺少耗材档案，无法按产品筛选库存', type: 'warning' })
        return
      }
      this.inventoryPickRowIndex = rowIndex
      this.inventoryLockedMaterialId = mid
      this.DialogComponentShow = true
      this.warehouseValue = this.form.warehouseId
    },
    refDeptApply() {
      if (this.stkIoBillEntryList.length > 0) {
        this.$message({ message: '已有出库明细时不能引用单据', type: 'warning' });
        return;
      }
      this.warehouseValue = this.form.warehouseId;
      this.departmentValue = this.form.departmentId;
      this.DialogDApplyComponentShow = true;
    },
    refDepPurchaseApply() {
      if (this.stkIoBillEntryList.length > 0) {
        this.$message({ message: '已有出库明细时不能引用单据', type: 'warning' });
        return;
      }
      this.warehouseValue = this.form.warehouseId;
      this.departmentValue = this.form.departmentId;
      this.DialogDepPurchaseApplyComponentShow = true;
    },
    refRkApply() {
      if (this.stkIoBillEntryList.length > 0) {
        this.$message({ message: '已有出库明细时不能引用单据', type: 'warning' });
        return;
      }
      this.warehouseValue = this.form.warehouseId;
      this.departmentValue = this.form.departmentId;
      this.DialogRkApplyComponentShow = true;
    },
    /** 出库科室是否未填（入库申请科室为空时需弹窗选择） */
    isOutboundDeptEmpty(deptId) {
      return deptId === null || deptId === undefined || deptId === ''
        || (typeof deptId === 'string' && String(deptId).trim() === '');
    },
    /** 引用入库单：拉取明细（入库单已有申请科室时 deptOverride 传 null；无申请科室时在弹窗选科后传入） */
    loadCkEntriesByRkApply(rkApplyId, deptOverride) {
      const keepCreater = this.form.createrName;
      const keepCreateBy = this.form.createBy;
      return createCkEntriesByRkApply({ rkApplyId: String(rkApplyId) }).then(response => {
        if (response && response.data) {
          this.form = response.data;
          if (!this.form.createrName && keepCreater) {
            this.form.createrName = keepCreater;
          }
          if (!this.form.createBy && keepCreateBy) {
            this.form.createBy = keepCreateBy;
          }
          if (deptOverride != null && !this.isOutboundDeptEmpty(deptOverride)) {
            if (!this.assertOutboundDepartmentEnabled(deptOverride)) {
              return;
            }
            this.form.departmentId = deptOverride;
          }
          this.stkIoBillEntryList = response.data.stkIoBillEntryList || [];
          this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
          this.form.billStatus = '1';
          this.form.billType = '201';
          this.pendingRkApplyIdForCk = null;
          this.rkOutDeptTempId = null;
          this.rkOutDeptDialogVisible = false;
          this.$nextTick(() => this.refreshEntryStockQty());
        }
      }).catch(() => {
        this.$message.error('加载入库单生成出库明细失败');
      });
    },
    confirmRkOutDept() {
      if (this.isOutboundDeptEmpty(this.rkOutDeptTempId)) {
        this.$message.error('请选择出库科室');
        return;
      }
      const rkSel = this.$refs.rkOutDeptSelect;
      if (rkSel && rkSel.isDepartmentDisabled && rkSel.isDepartmentDisabled(this.rkOutDeptTempId)) {
        this.$message.warning('该科室已经停用请核对！');
        this.rkOutDeptTempId = null;
        return;
      }
      if (this.pendingRkApplyIdForCk) {
        this.loadCkEntriesByRkApply(this.pendingRkApplyIdForCk, this.rkOutDeptTempId);
      }
    },
    handleRkOutDeptChange(deptId, dept) {
      if (deptId == null || deptId === '') {
        return;
      }
      const hit = dept || (this.$refs.rkOutDeptSelect && this.$refs.rkOutDeptSelect.getDepartmentById(deptId));
      if (this.isDepartmentStatusDisabled(hit)) {
        this.$message.warning('该科室已经停用请核对！');
        this.$nextTick(() => {
          this.rkOutDeptTempId = null;
        });
      }
    },
    cancelRkOutDeptPick() {
      this.pendingRkApplyIdForCk = null;
      this.rkOutDeptTempId = null;
      this.rkOutDeptDialogVisible = false;
    },
    handleRkOutDeptDialogClose() {
      this.rkOutDeptMissingHint = false;
      if (this.pendingRkApplyIdForCk) {
        this.pendingRkApplyIdForCk = null;
        this.rkOutDeptTempId = null;
      }
    },
    closeDialog() {
      //关闭“弹窗组件”
      this.DialogComponentShow = false
      this.inventoryPickRowIndex = null
      this.inventoryLockedMaterialId = null
    },
    closeDApplyDialog() {
      //关闭“弹窗组件”
      this.DialogDApplyComponentShow = false
    },
    closeDepPurchaseApplyDialog() {
      this.DialogDepPurchaseApplyComponentShow = false
    },
    closeRkApplyDialog() {
      //关闭“弹窗组件”
      this.DialogRkApplyComponentShow = false
    },
    /** 解析库存/明细有效期（endTime 或 endDate） */
    resolveInventoryExpiryDate(row) {
      if (!row) return null;
      return row.endTime || row.endDate || null;
    },
    /** 有效期是否早于今天（已过期） */
    isInventoryExpired(row) {
      const raw = this.resolveInventoryExpiryDate(row);
      if (raw == null || raw === '') return false;
      const end = new Date(raw);
      if (Number.isNaN(end.getTime())) return false;
      end.setHours(0, 0, 0, 0);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return end.getTime() < today.getTime();
    },
    inventoryExpiredMessage(row) {
      const m = row && row.material;
      const name = (m && m.name) || (m && m.code) || '该产品';
      const raw = this.resolveInventoryExpiryDate(row);
      const expStr = raw ? this.parseTime(raw, '{y}-{m}-{d}') : '';
      return expStr
        ? `${name}有效期为 ${expStr}，已过期，不能再进行出库`
        : `${name}已过期，不能再进行出库`;
    },
    assertInventoryNotExpired(row) {
      if (!this.isInventoryExpired(row)) return true;
      this.$modal.msgError(this.inventoryExpiredMessage(row));
      return false;
    },
    selectData(val) {
      const rows = Array.isArray(val) ? val : (val ? [val] : []);
      if (!rows.length) return;
      const pickIdx = this.inventoryPickRowIndex
      if (pickIdx != null && pickIdx >= 0) {
        const item = rows[0]
        if (!item) {
          this.inventoryPickRowIndex = null
          this.inventoryLockedMaterialId = null
          return
        }
        const target = this.stkIoBillEntryList[pickIdx]
        if (!target) {
          this.inventoryPickRowIndex = null
          this.inventoryLockedMaterialId = null
          return
        }
        const existedOther = new Set(
          this.stkIoBillEntryList
            .map((e, i) => (i !== pickIdx && e && e.batchNo ? String(e.batchNo).trim() : ''))
            .filter(Boolean)
        )
        if (item.batchNo && existedOther.has(String(item.batchNo).trim())) {
          this.$modal.msgError('该批次号已在其它明细行使用，请选择其它批次')
          return
        }
        if (!this.assertInventoryNotExpired(item)) {
          return
        }
        this.applyInventoryBatchToEntry(target, item, target.qty)
        this.$set(target, '_manualBatch', true)
        this.qtyChange(target)
        this.inventoryPickRowIndex = null
        this.inventoryLockedMaterialId = null
        this.refreshEntryStockQty([target.materialId])
        return
      }
      const existedMaterial = new Set(
        (this.stkIoBillEntryList || [])
          .map(e => (e && e.materialId != null ? String(e.materialId) : ''))
          .filter(Boolean)
      )
      const seen = new Set()
      rows.forEach((item) => {
        if (!item || item.materialId == null) return
        const mid = String(item.materialId)
        if (seen.has(mid)) return
        seen.add(mid)
        if (existedMaterial.has(mid)) {
          this.$modal.msgError('该产品已在出库明细中，请直接填写数量或点击「选批次」')
          return
        }
        const obj = this.buildEmptyOutboundEntry(item)
        this.stkIoBillEntryList.push(obj)
        if (Array.isArray(this.form.docRefList)) {
          this.form.docRefList.push({ refType: null })
        }
        existedMaterial.add(mid)
      })
      this.refreshEntryStockQty()
      this.refreshDetailSummary()
    },
    newFifoGroupId() {
      return `fifo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    },
    buildEmptyOutboundEntry(item) {
      const price = (item.material && item.material.price != null && item.material.price !== '')
        ? item.material.price
        : item.unitPrice
      return {
        materialId: item.materialId,
        unitPrice: price,
        qty: '',
        amt: '',
        batchNo: '',
        batchNumber: '',
        beginTime: '',
        endTime: '',
        supplierId: item.supplierId,
        supplerId: item.supplerId != null ? item.supplerId : item.supplierId,
        remark: '',
        material: item.material,
        warehouseId: item.warehouseId != null ? item.warehouseId : this.form.warehouseId,
        stkInventoryId: null,
        kcNo: null,
        _manualBatch: false,
        _fifoGroupId: this.newFifoGroupId()
      }
    },
    applyInventoryBatchToEntry(entry, inv, qty) {
      if (!entry || !inv) return
      entry.materialId = inv.materialId != null ? inv.materialId : entry.materialId
      if (inv.material) {
        entry.material = inv.material
      }
      const price = (inv.material && inv.material.price != null && inv.material.price !== '')
        ? inv.material.price
        : (entry.unitPrice != null && entry.unitPrice !== '' ? entry.unitPrice : inv.unitPrice)
      entry.unitPrice = price
      if (qty !== undefined && qty !== null) {
        this.$set(entry, 'qty', qty)
      }
      entry.batchNo = inv.batchNo || ''
      entry.batchNumber = inv.batchNumber || inv.materialNo || ''
      entry.beginTime = inv.beginTime || ''
      entry.endTime = inv.endTime || ''
      entry.supplierId = inv.supplierId
      entry.supplerId = inv.supplerId != null ? inv.supplerId : inv.supplierId
      if (inv.id != null) {
        entry.stkInventoryId = inv.id
        entry.kcNo = String(inv.id)
      } else {
        entry.stkInventoryId = null
        entry.kcNo = null
      }
      if (inv.warehouseId != null) {
        entry.warehouseId = inv.warehouseId
      }
      this.qtyChange(entry)
    },
    clearEntryBatchFields(entry) {
      if (!entry) return
      entry.batchNo = ''
      entry.batchNumber = ''
      entry.beginTime = ''
      entry.endTime = ''
      entry.stkInventoryId = null
      entry.kcNo = null
      this.qtyChange(entry)
    },
    fifoInventoryTime(row) {
      if (!row) return 0
      const raw = row.warehouseDate || row.beginTime || row.createTime || ''
      const t = new Date(raw).getTime()
      return Number.isNaN(t) ? 0 : t
    },
    sortInventoryFifo(a, b) {
      const ta = this.fifoInventoryTime(a)
      const tb = this.fifoInventoryTime(b)
      if (ta !== tb) return ta - tb
      const ia = a && a.id != null ? Number(a.id) : 0
      const ib = b && b.id != null ? Number(b.id) : 0
      return ia - ib
    },
    inventoryRowKey(inv) {
      if (!inv) return ''
      if (inv.id != null) return `id_${inv.id}`
      if (inv.batchNo) return `bn_${inv.batchNo}`
      return ''
    },
    occupiedQtyMapExceptGroup(groupId, materialId) {
      const map = {}
      ;(this.stkIoBillEntryList || []).forEach((e) => {
        if (!e) return
        if (groupId && e._fifoGroupId === groupId) return
        if (materialId != null && String(e.materialId) !== String(materialId)) return
        const key = e.kcNo != null && String(e.kcNo).trim() !== ''
          ? `id_${e.kcNo}`
          : (e.batchNo ? `bn_${e.batchNo}` : '')
        if (!key) return
        const q = Number(e.qty) || 0
        map[key] = (map[key] || 0) + q
      })
      return map
    },
    cloneOutboundEntryShell(src) {
      return {
        materialId: src.materialId,
        unitPrice: src.unitPrice,
        qty: '',
        amt: '',
        batchNo: '',
        batchNumber: '',
        beginTime: '',
        endTime: '',
        supplierId: src.supplierId,
        supplerId: src.supplerId,
        remark: src.remark || '',
        material: src.material,
        warehouseId: src.warehouseId,
        stkInventoryId: null,
        kcNo: null,
        stockQty: src.stockQty,
        // 引用仓库申请单/科室申购单时必须保留，否则 FIFO 重分配后丢失，关联表写不进、未引用页不过滤
        whApplyEntryId: src.whApplyEntryId || null,
        depPurApplyEntryId: src.depPurApplyEntryId || null,
        _manualBatch: false,
        _fifoGroupId: src._fifoGroupId
      }
    },
    async onEntryQtyCommit(row, rowIndex) {
      this.qtyChange(row)
      if (!row || row._manualBatch) {
        return
      }
      if (this.fifoAllocating) {
        return
      }
      const qty = Number(row.qty)
      if (!row.qty || String(row.qty).trim() === '' || !Number.isFinite(qty) || qty <= 0) {
        this.collapseFifoGroupToEmpty(row, rowIndex)
        return
      }
      await this.allocateFifoByQty(row, rowIndex, qty)
    },
    collapseFifoGroupToEmpty(row, rowIndex) {
      const groupId = row && row._fifoGroupId
      if (!groupId) {
        this.clearEntryBatchFields(row)
        row.qty = ''
        this.qtyChange(row)
        return
      }
      const list = this.stkIoBillEntryList
      const keepIdx = list.findIndex((e) => e && e._fifoGroupId === groupId)
      if (keepIdx < 0) return
      const keep = list[keepIdx]
      for (let i = list.length - 1; i >= 0; i--) {
        if (i !== keepIdx && list[i] && list[i]._fifoGroupId === groupId) {
          list.splice(i, 1)
          if (Array.isArray(this.form.docRefList) && i < this.form.docRefList.length) {
            this.form.docRefList.splice(i, 1)
          }
        }
      }
      keep.qty = ''
      this.clearEntryBatchFields(keep)
      this.refreshDetailSummary()
    },
    async fetchMaterialInventoryRows(warehouseId, materialId) {
      const res = await listInventoryPick({
        warehouseId,
        materialId,
        pageNum: 1,
        pageSize: 5000,
        excludeZeroQty: true
      })
      let invRows = (res && res.rows) || []
      invRows = invRows.filter((it) => it && String(it.materialId) === String(materialId) && Number(it.qty) > 0)
      invRows = invRows.filter((it) => !this.isInventoryExpired(it))
      invRows.sort(this.sortInventoryFifo)
      return invRows
    },
    async allocateFifoByQty(row, rowIndex, requestQty) {
      const warehouseId = this.form.warehouseId
      const materialId = row.materialId
      if (!warehouseId || materialId == null) {
        this.$message.warning('请先选择仓库和耗材')
        return false
      }
      if (this.fifoAllocating) {
        return false
      }
      this.fifoAllocating = true
      try {
        if (typeof document !== 'undefined' && document.activeElement && document.activeElement.blur) {
          document.activeElement.blur()
        }
        const invRows = await this.fetchMaterialInventoryRows(warehouseId, materialId)
        if (!invRows.length) {
          this.$modal.msgError('该产品没有可出库库存')
          this.collapseFifoGroupToEmpty(row, rowIndex)
          return false
        }
        let groupId = row._fifoGroupId
        if (!groupId) {
          groupId = this.newFifoGroupId()
          this.$set(row, '_fifoGroupId', groupId)
        }
        const occupied = this.occupiedQtyMapExceptGroup(groupId, materialId)
        const allocations = []
        let remain = Number(requestQty) || 0
        for (let i = 0; i < invRows.length && remain > 0; i++) {
          const inv = invRows[i]
          const key = this.inventoryRowKey(inv)
          const avail = Math.max(0, (Number(inv.qty) || 0) - (occupied[key] || 0))
          if (avail <= 0) continue
          const take = Math.min(remain, avail)
          if (take <= 0) continue
          allocations.push({ inv, take })
          remain -= take
        }
        if (!allocations.length) {
          this.$modal.msgError('该产品可出库库存已被其它明细占用')
          return false
        }
        if (remain > 0) {
          this.$modal.msgError(`库存不足，最多可出库 ${this.roundFifoQty(requestQty - remain)}`)
        }
        const list = this.stkIoBillEntryList || []
        const keptBefore = []
        const keptAfter = []
        let seenGroup = false
        list.forEach((e) => {
          if (e && e._fifoGroupId === groupId) {
            seenGroup = true
            return
          }
          if (!seenGroup) keptBefore.push(e)
          else keptAfter.push(e)
        })
        const shell = this.cloneOutboundEntryShell(row)
        shell._fifoGroupId = groupId
        const newRows = allocations.map(({ inv, take }) => {
          const entry = this.cloneOutboundEntryShell(shell)
          this.applyInventoryBatchToEntry(entry, inv, take)
          this.$set(entry, 'qty', take)
          this.$set(entry, '_manualBatch', false)
          this.$set(entry, '_fifoGroupId', groupId)
          this.$set(entry, '_fifoRequestQty', requestQty)
          this.qtyChange(entry)
          return entry
        })
        this.stkIoBillEntryList = keptBefore.concat(newRows, keptAfter)
        if (Array.isArray(this.form.docRefList)) {
          const refsBefore = []
          const refsAfter = []
          let seenRef = false
          const oldList = list
          this.form.docRefList.forEach((ref, i) => {
            const e = oldList[i]
            if (e && e._fifoGroupId === groupId) {
              seenRef = true
              return
            }
            if (!seenRef) refsBefore.push(ref)
            else refsAfter.push(ref)
          })
          const refs = newRows.map(() => ({ refType: null }))
          this.$set(this.form, 'docRefList', refsBefore.concat(refs, refsAfter))
        }
        this.refreshEntryStockQty([materialId])
        this.refreshDetailSummary()
        return remain <= 0
      } catch (e) {
        this.$message.error('按先入先出取库存失败')
        return false
      } finally {
        this.fifoAllocating = false
      }
    },
    roundFifoQty(n) {
      const x = Number(n)
      if (!Number.isFinite(x)) return 0
      return Math.round(x * 1000) / 1000
    },
    async ensureAllFifoAllocated() {
      const processed = new Set()
      for (let guard = 0; guard < 50; guard++) {
        const list = this.stkIoBillEntryList || []
        let target = null
        let requestQty = 0
        for (let i = 0; i < list.length; i++) {
          const e = list[i]
          if (!e || e._manualBatch) continue
          const gid = e._fifoGroupId || `row_${i}`
          if (processed.has(gid)) continue
          const members = e._fifoGroupId
            ? list.filter((x) => x && x._fifoGroupId === e._fifoGroupId)
            : [e]
          requestQty = members.reduce((s, m) => s + (Number(m.qty) || 0), 0)
          if (requestQty <= 0) {
            processed.add(gid)
            continue
          }
          target = members[0]
          processed.add(gid)
          break
        }
        if (!target) break
        await this.allocateFifoByQty(target, this.stkIoBillEntryList.indexOf(target), requestQty)
      }
      return true
    },

    /** 仓库申请单（科室申领按仓拆分）：带出 wh_warehouse_apply_id、明细 wh_apply_entry_id，保存后写入 wh_wh_apply_ck_entry_ref */
    selectWhApplyData(row) {
      if (!row || !row.id) return;
      if (!this.isOutboundDeptEmpty(this.form.warehouseId) && String(this.form.warehouseId) !== String(row.warehouseId)) {
        this.$modal.msgError('所选仓库申请单仓库与表头仓库不一致，不能带入');
        return;
      }
      if (!this.isOutboundDeptEmpty(this.form.departmentId) && !this.isOutboundDeptEmpty(row.departmentId)
        && String(this.form.departmentId) !== String(row.departmentId)) {
        this.$modal.msgError('所选仓库申请单科室与表头科室不一致，不能带入');
        return;
      }
      const keepCreater = this.form.createrName;
      const keepCreateBy = this.form.createBy;
      createCkEntriesByWhApply({ whWarehouseApplyId: String(row.id) }).then(response => {
        if (response && response.data) {
          this.form = response.data;
          if (!this.form.createrName && keepCreater) {
            this.form.createrName = keepCreater;
          }
          if (!this.form.createBy && keepCreateBy) {
            this.form.createBy = keepCreateBy;
          }
          this.stkIoBillEntryList = response.data.stkIoBillEntryList || [];
          this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
          this.form.billStatus = '1';
          this.form.billType = '201';
          if (!this.form.recipientName && row.auditPersonName) {
            this.$set(this.form, 'recipientName', row.auditPersonName);
          }
          this.DialogDApplyComponentShow = false;
          this.$nextTick(() => this.refreshEntryStockQty());
        }
      }).catch(() => {
        this.$message.error("加载仓库申请单生成出库明细失败");
      });
    },
    /** 科室申购单：带出 dep_purchase_apply_id、明细 dep_pur_apply_entry_id，保存后写入 dep_pur_apply_ck_entry_ref */
    selectDepPurchaseApplyData(row) {
      if (!row || !row.id) return;
      if (!this.isOutboundDeptEmpty(this.form.warehouseId) && String(this.form.warehouseId) !== String(row.warehouseId)) {
        this.$modal.msgError('所选科室申购单仓库与表头仓库不一致，不能带入');
        return;
      }
      if (!this.isOutboundDeptEmpty(this.form.departmentId) && !this.isOutboundDeptEmpty(row.departmentId)
        && String(this.form.departmentId) !== String(row.departmentId)) {
        this.$modal.msgError('所选科室申购单科室与表头科室不一致，不能带入');
        return;
      }
      const keepCreater = this.form.createrName;
      const keepCreateBy = this.form.createBy;
      createCkEntriesByDepPurchaseApply({ depPurchaseApplyId: row.id }).then(response => {
        if (response && response.data) {
          this.form = response.data;
          if (!this.form.createrName && keepCreater) {
            this.form.createrName = keepCreater;
          }
          if (!this.form.createBy && keepCreateBy) {
            this.form.createBy = keepCreateBy;
          }
          this.stkIoBillEntryList = response.data.stkIoBillEntryList || [];
          this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
          this.form.billStatus = '1';
          this.form.billType = '201';
          this.DialogDepPurchaseApplyComponentShow = false;
          this.$nextTick(() => this.refreshEntryStockQty());
        }
      }).catch(() => {
        this.$message.error("加载科室申购单生成出库明细失败");
      });
    },
    async selectRkApplyData(val) {
      const rkApplyId = Array.isArray(val) ? val[0].id : val.id;
      if (!rkApplyId) return;
      this.DialogRkApplyComponentShow = false;
      const presetWh = this.form.warehouseId;
      const presetDept = this.form.departmentId;

      try {
        const headRes = await getInWarehouse(rkApplyId);
        const rkBill = headRes && headRes.data;
        if (!rkBill) {
          this.$message.error('获取入库单信息失败');
          return;
        }
        if (rkBill.warehouseId == null || rkBill.warehouseId === '') {
          this.$message.error('所选入库单无仓库信息，无法引用生成出库单');
          return;
        }
        if (!this.isOutboundDeptEmpty(presetWh) && String(presetWh) !== String(rkBill.warehouseId)) {
          this.$message.error('所选入库单仓库与表头仓库不一致，不能带入');
          return;
        }
        const deptId = rkBill.departmentId;
        if (!this.isOutboundDeptEmpty(presetDept) && !this.isOutboundDeptEmpty(deptId)
          && String(presetDept) !== String(deptId)) {
          this.$message.error('所选入库单科室与表头科室不一致，不能带入');
          return;
        }
        if (this.isOutboundDeptEmpty(deptId)) {
          if (!this.isOutboundDeptEmpty(presetDept)) {
            await this.loadCkEntriesByRkApply(rkApplyId, presetDept);
            return;
          }
          this.pendingRkApplyIdForCk = rkApplyId;
          this.rkOutDeptTempId = null;
          this.rkOutDeptMissingHint = true;
          this.rkOutDeptDialogVisible = true;
          return;
        }
        await this.loadCkEntriesByRkApply(rkApplyId, null);
      } catch (e) {
        const m = (e && e.response && e.response.data && e.response.data.msg) || (e && e.msg) || '获取入库单信息失败';
        this.$message.error(m);
      }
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
    // 取消按钮：v-show 瞬时隐藏，再异步清空表单（不销毁弹窗实例）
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
        billNo: null,
        refBillNo: null,
        recipientName: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        totalAmount: null,
        remark: null,
        auditBy: null,
        createrName:null,
        auditPersonName:null,
        auditDate:null,
        docRefList: []
      };
      this.stkIoBillEntryList = [];
      this.detailSelectedRowMap = {};
      this.rkOutDeptDialogVisible = false;
      this.rkOutDeptTempId = null;
      this.rkOutDeptMissingHint = false;
      this.pendingRkApplyIdForCk = null;
      this.inventoryPickRowIndex = null;
      this.inventoryLockedMaterialId = null;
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
      this.refreshDetailSummary();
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
      this.refreshDetailSummary();
    },
    /** 嵌套字段排序：按 path 如 'warehouse.name' 取值后比较 */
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
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
          this.prefetchEditDialog();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.dateQueryType = 'bill';
      this.queryParams.params = this.queryParams.params || {};
      this.queryParams.params.docRefStatus = null;
      this.handleQuery();
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : '';
    },
    applyMainRowClassName({ row, rowIndex }) {
      this.warehouseListIndex({ row, rowIndex });
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table || !this.warehouseList || !this.warehouseList.length) {
        return;
      }
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length) {
        return;
      }
      this.warehouseList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      const pageKeys = (this.warehouseList || [])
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
    /** 双击行切换勾选（操作列/单号列除外） */
    handleMainRowDblclick(row, column) {
      if (!row) return;
      if (column && (column.type === 'selection' || column.label === '操作' || column.property === 'billNo')) {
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
      getOutWarehouse(id).then(response => {
        this.form = response.data;
        this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
        this.stkIoBillEntryList = response.data.stkIoBillEntryList;
        this.showEditDialog();
        this.action = false;
        // 保留实际单据状态，已审核才显示弹窗内打印
        this.form.billStatus = response.data.billStatus != null ? String(response.data.billStatus) : '1';
        this.form.billType = response.data.billType != null ? String(response.data.billType) : '201';
        this.title = "查看出库";
        this.$nextTick(() => this.refreshEntryStockQty());
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.showEditDialog();
      this.form.billStatus = '1';
      this.form.billType = '201';
      //操作人
      var userName = this.$store.state.user.name;
      var userId = this.$store.state.user.userId;
      this.form.createBy = userId;
      this.form.createrName = userName;
      // 默认仓库：取用户管理中维护的默认值
      const defaultWarehouseId = this.$store.getters.defaultWarehouseId || this.$store.state.user.defaultWarehouseId;
      if (defaultWarehouseId != null && defaultWarehouseId !== '') {
        this.form.warehouseId = defaultWarehouseId;
      }
      this.title = "添加出库";
      this.action = true;
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getOutWarehouse(id).then(response => {
        this.form = response.data;
        this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
        this.form.billStatus = '1';
        this.form.billType = '201';
        this.stkIoBillEntryList = response.data.stkIoBillEntryList;
        this.showEditDialog();
        this.action = true;
        this.title = "修改出库";
        this.$nextTick(() => this.refreshEntryStockQty());
      });
    },
    reloadOutboundEntriesAfterSave(billId) {
      if (billId == null) {
        return Promise.resolve();
      }
      return getOutWarehouse(billId).then(response => {
        const data = response && response.data ? response.data : response;
        if (!data) {
          return;
        }
        if (data.billNo) {
          this.form.billNo = data.billNo;
        }
        if (Object.prototype.hasOwnProperty.call(data, 'recipientName')) {
          this.$set(this.form, 'recipientName', data.recipientName);
        }
        this.$set(this.form, 'docRefList', Array.isArray(data.docRefList) ? data.docRefList : []);
        this.stkIoBillEntryList = data.stkIoBillEntryList || [];
        this.$nextTick(() => this.refreshEntryStockQty && this.refreshEntryStockQty());
      }).catch(() => {});
    },
    /** 提交按钮 */
    async submitForm() {
      if (this.submitLoading) {
        return;
      }
      this.$refs["form"].validate(async (valid) => {
        if (valid) {
          if (!this.assertOutboundDepartmentEnabled(this.form.departmentId)) {
            return;
          }
          if (!assertBillHasEntries(this.stkIoBillEntryList, this, '请至少添加一条出库明细')) {
            return;
          }
          if (!assertBillMaterialLinesQtyNotZero(this.stkIoBillEntryList, this)) {
            return;
          }
          await this.ensureAllFifoAllocated();
          for (const [index, entry] of this.stkIoBillEntryList.entries()) {
            const bn = entry && entry.batchNo != null ? String(entry.batchNo).trim() : ''
            if (!bn) {
              this.$modal.msgError(`第${index + 1}行未选择批次，请点击「选批次」或通过「添加」选择库存`)
              return
            }
            if (entry.kcNo == null || String(entry.kcNo).trim() === '') {
              this.$modal.msgError(`第${index + 1}行缺少库存行标识，请重新选择批次`)
              return
            }
            if (this.isInventoryExpired(entry)) {
              this.$modal.msgError(this.inventoryExpiredMessage(entry))
              return
            }
          }
          const scopeErrs = await collectCkThScopeErrors(this.form, this.stkIoBillEntryList, this.form.billType)
          if (scopeErrs.length) {
            this.$modal.msgError(scopeErrs.join('；'))
            return
          }
          // 校验明细批次号是否有重复
          const batchMap = new Map();
          for (const [index, entry] of this.stkIoBillEntryList.entries()) {
            const key = entry && entry.batchNo && String(entry.batchNo).trim();
            if (!key) continue;
            if (batchMap.has(key)) {
              this.$modal.msgError(`明细第${batchMap.get(key)}行与第${index + 1}行批次号重复，请检查后再保存`);
              return;
            }
            batchMap.set(key, index + 1);
          }
          // 新增/修改耗材校验逻辑：存在未审核出库单则提示（修改时排除当前单据）
          for (const [index, entry] of this.stkIoBillEntryList.entries()) {
            if (entry.materialId) {
              try {
                const res = await listCTKWarehouse({
                  materialId: entry.materialId,
                  warehouseId: this.form.warehouseId,
                  billNo:'CK',
                  billStatus: 1
                });
                let list = res && Array.isArray(res) ? res : [];
                if (this.form.id != null) {
                  list = list.filter(item => item.id != null && String(item.id) !== String(this.form.id));
                }
                if (list.length > 0) {
                  this.$modal.msgError(`第${index + 1}行耗材存在未审核出库单，请先审核后再出库`);
                  return;
                }
              } catch (error) {
                console.error("校验请求失败:", error);
              }
            }
          }

          // 确保明细带出后端需要的 suppler_id（与 supplierId 兼容）
          this.stkIoBillEntryList.forEach(item => {
            if (item.supplerId == null && item.supplierId != null) item.supplerId = item.supplierId;
          });
          this.form.stkIoBillEntryList = this.stkIoBillEntryList;
          if (!Array.isArray(this.form.docRefList)) {
            this.$set(this.form, 'docRefList', []);
          }
          var totalAmt = 0;
          this.stkIoBillEntryList.forEach(item => {
            if(item.amt){
              totalAmt += parseFloat(item.amt);
            }
          });
          this.form.totalAmount = this.toMoneyStorage(totalAmt);
          this.submitLoading = true;
          if (this.form.id != null) {
            updateOutWarehouse(this.form).then(response => {
              this.$modal.msgSuccess((response && response.msg) || "修改成功");
              const filteredCount = Number(response && response.data && response.data.dedupFilteredCount) || 0;
              if (filteredCount > 0) this.$message.warning(`后台已自动过滤 ${filteredCount} 条重复明细`);
              return this.reloadOutboundEntriesAfterSave(this.form.id);
            }).then(() => {
              this.getList();
            }).finally(() => {
              this.submitLoading = false;
            });
          } else {
            addOutWarehouse(this.form).then(response => {
              this.$modal.msgSuccess((response && response.msg) || "新增成功");
              const filteredCount = Number(response && response.data && response.data.dedupFilteredCount) || 0;
              if (filteredCount > 0) this.$message.warning(`后台已自动过滤 ${filteredCount} 条重复明细`);
              // 用后端返回的 id、billNo 更新当前 form，使下次保存走修改逻辑（request 拦截器返回 res.data，实体在 response.data）
              const resData = response && response.data;
              if (resData && (resData.id != null || resData.billNo != null)) {
                this.form.id = resData.id;
                this.form.billNo = resData.billNo;
              }
              return this.reloadOutboundEntriesAfterSave(this.form.id);
            }).then(() => {
              this.getList();
            }).finally(() => {
              this.submitLoading = false;
            });
          }
        }
      });
    },
    /** 枣强：弹窗内审核当前出库单（逻辑与出库审核页 handleAudit 一致） */
    async handleModalAudit() {
      const id = this.form.id;
      if (!id) {
        this.$modal.msgWarning('请先保存后再审核');
        return;
      }
      if (String(this.form.billStatus) === '2') {
        this.$modal.msgWarning('该单据已审核，不能再次审核');
        return;
      }
      const auditBy = this.$store.state.user.userId;
      try {
        const res = await getOutWarehouse(id);
        const data = res.data;
        const docLabel = data.billType == 301 ? '退货单' : '出库单';
        if (!assertBillEntriesForAudit(data.stkIoBillEntryList, this, docLabel)) {
          return;
        }
        const errs = await collectCkThScopeErrors(data, data.stkIoBillEntryList, data.billType);
        if (errs.length) {
          this.$modal.msgError(errs.join('；'));
          return;
        }
        const billNo = data.billNo || id;
        await this.$modal.confirm('确定要审核"' + billNo + '"的数据项？');
        await auditOutWarehouse({ id: id, auditBy: auditBy });
        this.$modal.msgSuccess('审核出库成功！');
        this.getList();
        const response = await getOutWarehouse(id);
        this.form = response.data;
        this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
        this.form.billStatus = '2';
        this.form.billType = '201';
        this.stkIoBillEntryList = response.data.stkIoBillEntryList;
        this.action = false;
        this.title = '查看出库';
        this.$nextTick(() => this.refreshEntryStockQty());
      } catch (e) {
        // 用户取消确认或请求失败
      }
    },
    /** 弹窗内打印：仅已审核单据（全局） */
    handleModalPrint() {
      if (!this.form || !this.form.id) {
        this.$modal.msgWarning('缺少单据信息，无法打印');
        return;
      }
      if (String(this.form.billStatus) !== '2') {
        this.$modal.msgWarning('请先完成审核后再打印');
        return;
      }
      this.handlePrint(this.form, true);
    },
    /** 弹窗内新增单据：不关弹窗；清空当前单并按列表「新增」初始化，切到添加出库 */
    handleModalNewBill() {
      if (this.submitLoading) {
        return;
      }
      const hasContent = !!(this.form && this.form.id)
        || (Array.isArray(this.stkIoBillEntryList) && this.stkIoBillEntryList.length > 0);
      const startNew = () => {
        this.checkedStkIoBillEntry = [];
        this.action = true;
        this.title = '添加出库';
        this.handleAdd();
        this.form.id = null;
        this.form.billNo = null;
        this.$set(this.form, 'billStatus', '1');
        this.$set(this.form, 'billType', '201');
        this.editDialogKey += 1;
        this.$nextTick(() => {
          this.action = true;
          this.title = '添加出库';
          this.$set(this.form, 'billStatus', '1');
          this.$set(this.form, 'billType', '201');
          if (typeof this.refreshDetailSummary === 'function') {
            this.refreshDetailSummary();
          }
        });
      };
      if (!hasContent) {
        startNew();
        return;
      }
      this.$modal.confirm('将清空当前单据并开始新增，是否继续？').then(() => {
        setTimeout(() => startNew(), 100);
      }).catch(() => {});
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id || this.ids;
      this.$modal.confirm('是否确认删除出库编号为"' + ids + '"的数据项？').then(function() {
        return delOutWarehouse(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 打印按钮操作 */
    handlePrint(row, print) {
      // 如果传入 print 参数为 true，直接执行打印
      if (print === true) {
        if (!row || row.id == null) {
          this.$modal.msgWarning('缺少单据信息，无法打印')
          return
        }
        recordOutWarehousePrint(row.id).then(() => {
          row.printDate = new Date()
          const nick = this.$store.state.user && this.$store.state.user.nickName
          const userName = this.$store.state.user && this.$store.state.user.name
          row.printPerson = nick || userName || row.printPerson
        }).catch(() => {})
        // 先关弹窗再进打印页，避免长会话下遮罩/抽屉残留盖住打印页呈「白屏」
        this.open = false
        this.modalObj.show = false
        this.$router.push({
          path: '/print/outbound',
          query: {
            id: String(row.id),
            from: encodeURIComponent(this.$route.fullPath)
          }
        })
        return
      }
      // 否则显示选择打印方式的对话框
      this.modalObj = {
        show: true,
        title: '选择打印方式',
        width: '520px',
        component: 'print-type',
        form: {
          value: 2,
          row,
          printOrientation: 'landscape',
          paperType: 'third-split'
        },
        ok: () => {
          const orient = (this.modalObj.form && this.modalObj.form.printOrientation) || 'landscape'
          const paperType = (this.modalObj.form && this.modalObj.form.paperType) || 'third-split'
          this.modalObj.show = false
          if (this.modalObj.form.value === 1) {
            this.doPrintOut(row, false)
          } else {
            this.windowPrintOut(row, print, orient, paperType)
          }
        },
        cancel: () => {
          this.modalObj.show = false
        }
      }
    },
    windowPrintOut(row, print, printOrientation, paperType) {
      const orient = printOrientation || 'landscape'
      const pType = paperType || 'third-split'
      this.getOutWarehouseDetail(row).then(res => {
        if (print) {
          if (!this.modalObj.form) this.modalObj.form = {}
          this.modalObj.form.row = res
          this.modalObj.form.printOrientation = orient
          this.modalObj.form.paperType = pType
          this.$nextTick(() => {
            this.$refs['receiptOrderPrintRef'].start()
          })
          return
        }
        this.$nextTick(() => {
          this.modalObj = {
            show: true,
            title: '浏览器打印预览',
            width: '960px',
            component: 'window-print-preview',
            form: {
              value: 2,
              row: res,
              print,
              printOrientation: orient,
              paperType: pType
            },
            ok: () => {
              this.modalObj.show = false
            },
            cancel: () => {
              this.modalObj.show = false
            }
          }
        })
      })
    },
    doPrintOut(row, print) {
      this.getOutWarehouseDetail(row).then(result => {
        if (print) {
          this.$lodop.print(STOCK_OUT_TEMPLATE, [result])
        } else {
          this.$lodop.preview(STOCK_OUT_TEMPLATE, [result])
        }
      })
    },
    //组装打印信息
    getOutWarehouseDetail(row) {
      return getOutWarehouse(row.id).then(response => {
        return buildOutboundPrintRowFromDetail(row, response.data)
      })
    },
    /** 出库明细序号 */
    rowStkIoBillEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    applyDetailRowClassName({ row, rowIndex }) {
      this.rowStkIoBillEntryIndex({ row, rowIndex });
      void this.detailSelectionTick;
      if (this.detailSelectedRowMap && this.detailSelectedRowMap[rowIndex]) {
        return 'apply-row-selected';
      }
      return '';
    },
    warehouseListIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    /** 出库明细添加按钮操作 */
    handleAddStkIoBillEntry() {
      let obj = {};
      obj.materialId = "";
      obj.unitPrice = "";
      obj.qty = "";
      obj.price = "";
      obj.amt = "";
      obj.batchNo = "";
      obj.batchNumber = "";
      obj.beginTime = "";
      obj.endTime = "";
      obj.remark = "";
      obj.supplierId = "";
      obj.supplerId = "";

      this.stkIoBillEntryList.push(obj);
    },
    /** 出库明细删除按钮操作 */
    handleDeleteStkIoBillEntry() {
      if (this.checkedStkIoBillEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的出库明细数据");
        return;
      }
      const removeSet = new Set(this.checkedStkIoBillEntry);
      const refs = Array.isArray(this.form.docRefList) ? this.form.docRefList : null;
      const nextEntries = [];
      const nextRefs = [];
      this.stkIoBillEntryList.forEach((item, idx) => {
        if (removeSet.has(item.index)) {
          return;
        }
        nextEntries.push(item);
        if (refs && idx < refs.length) {
          nextRefs.push(refs[idx]);
        }
      });
      this.stkIoBillEntryList = nextEntries;
      if (refs) {
        this.$set(this.form, 'docRefList', nextRefs);
      }
      this.detailSelectedRowMap = {};
      this.refreshDetailSummary();
    },
    copyOutEntryRow(rowIndex) {
      const src = this.stkIoBillEntryList[rowIndex];
      if (!src) {
        return;
      }
      const clone = cloneStkOutEntryForDuplicate(src);
      this.stkIoBillEntryList.splice(rowIndex + 1, 0, clone);
      if (!Array.isArray(this.form.docRefList)) {
        this.$set(this.form, 'docRefList', []);
      }
      const refs = this.form.docRefList;
      const refRow = rowIndex < refs.length ? cloneDocRefRowForDuplicate(refs[rowIndex]) : { refType: null };
      refs.splice(rowIndex + 1, 0, refRow);
    },
    deleteOutEntryRow(rowIndex) {
      this.stkIoBillEntryList.splice(rowIndex, 1);
      if (Array.isArray(this.form.docRefList) && rowIndex < this.form.docRefList.length) {
        this.form.docRefList.splice(rowIndex, 1);
      }
    },
    /** 复选框选中数据 */
    handleStkIoBillEntrySelectionChange(selection) {
      this.checkedStkIoBillEntry = selection.map(item => item.index);
      const nextMap = {};
      (selection || []).forEach((row) => {
        const idx = this.stkIoBillEntryList.indexOf(row);
        if (idx >= 0) {
          nextMap[idx] = true;
        }
      });
      this.detailSelectedRowMap = nextMap;
      this.detailSelectionTick++;
      this.$nextTick(() => {
        const t = this.$refs.stkIoBillEntry;
        if (t && typeof t.doLayout === 'function') {
          t.doLayout();
        }
      });
    },
    /** 明细表双击切换勾选（勾选列除外） */
    handleDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && (column.type === 'selection' || column.label === '操作')) {
        return;
      }
      const table = this.$refs.stkIoBillEntry;
      if (!table) return;
      const idx = (this.stkIoBillEntryList || []).indexOf(row);
      const selected = idx >= 0 && !!(this.detailSelectedRowMap && this.detailSelectedRowMap[idx]);
      table.toggleRowSelection(row, !selected);
    },
    /** 导出按钮操作：按单据隔离（单据号、科室名称 + 明细） */
    handleExport() {
      const params = { ...this.queryParams, billType: this.queryParams.billType || '201' }
      if (this.ids && this.ids.length > 0) {
        params.exportBillIds = this.ids.join(',')
      }
      this.download('warehouse/outWarehouse/exportGroupedByBill', params, `出库单导出_${new Date().getTime()}.xlsx`)
    },
    /** 列表行：导出该单拣货单 */
    handleExportRowPickList(row) {
      if (!row || !row.id) {
        return
      }
      const params = {
        billType: '201',
        exportBillIds: String(row.id),
        dateQueryType: this.queryParams.dateQueryType,
        beginDate: this.queryParams.beginDate,
        endDate: this.queryParams.endDate
      }
      const name = (row.billNo || row.id) + '_拣货单'
      this.download('warehouse/outWarehouse/exportGroupedByBill', params, `${name}_${new Date().getTime()}.xlsx`)
    },
    /** 明细区：导出当前单据拣货单 */
    handleExportDetailPickList() {
      if (!this.form || !this.form.id) {
        this.$modal.msgWarning('请先保存单据后再导出')
        return
      }
      const params = {
        billType: '201',
        exportBillIds: String(this.form.id),
        dateQueryType: this.queryParams.dateQueryType,
        beginDate: this.queryParams.beginDate,
        endDate: this.queryParams.endDate
      }
      const name = (this.form.billNo || this.form.id) + '_拣货单'
      this.download('warehouse/outWarehouse/exportGroupedByBill', params, `${name}_${new Date().getTime()}.xlsx`)
    }
  }
};
</script>

<style scoped>
/* 内部弹窗样式 - 占满整个遮罩层（与到货验收页面保持一致） */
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
  padding-bottom: 8px;
  box-sizing: border-box;
}

/* CK-添加明细：限制在主内容区，不盖左侧菜单；取消 95vh/底 padding */
::v-deep .inventory-select-mask.inventory-select-full-modal.local-modal-mask{
  position: absolute !important;
  left: -8px !important;
  right: -8px !important;
  top: -8px !important;
  bottom: -8px !important;
  width: auto !important;
  height: auto !important;
  max-width: none !important;
  z-index: 2000 !important;
  overflow: hidden !important;
}
::v-deep .inventory-select-mask.inventory-select-full-modal > .local-modal-content{
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
  padding-bottom: 0 !important;
  overflow: hidden !important;
  border-radius: 6px !important;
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

::v-deep .inventory-select-mask .modal-header .close-btn:hover,
::v-deep .inventory-select-mask .modal-header .close-btn:focus{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

::v-deep .local-modal-content .el-form{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 8px 0 8px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-content: flex-start;
  box-sizing: border-box;
}

::v-deep .inventory-select-mask.inventory-select-full-modal > .local-modal-content > .inventory-select-form.modal-form-compact{
  padding: 8px 0 12px !important;
}

/* 弹窗内三块区域：与标题栏同宽铺满（标题栏灰条为整行宽） */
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
  padding: 6px 8px 8px;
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
  line-height: 28px;
  height: 28px;
  font-size: 13px;
  color: #606266;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content{
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item.apply-modal-label-required .el-form-item__label,
::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label{
  color: #303133 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before{
  content: none !important;
  display: none !important;
  margin-right: 0 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .form-item-header-supplier .el-form-item__label{
  overflow: visible;
  padding-right: 6px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-date-editor,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-form-item__content > *{
  width: 140px !important;
  max-width: 140px !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow{
  flex: 1 1 auto !important;
  min-width: 200px;
  max-width: none !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-form-item__content > *{
  width: 100% !important;
  max-width: none !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-date-editor{
  width: 150px !important;
  max-width: 150px !important;
}

/* 单据号 / 供应商：同宽紧凑输入（162px） */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .el-form-item__content{
  max-width: 162px;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-select-compact,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-billno ::v-deep .el-input__inner,
::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-supplier ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 弹窗内明细表区：与到货验收一致（flex 铺满剩余高度） */
::v-deep .local-modal-content .apply-modal-table-panel{
  margin-top: 0;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: none;
  border-radius: 0;
  box-shadow: none;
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
  margin-top: 0;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-table-panel .apply-detail-table{
  margin-bottom: 0 !important;
  box-shadow: none;
}

/* 明细表可编辑列：与「数量」列同尺度（约 98px，small） */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-input-compact{
  width: 98px !important;
  max-width: 98px;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-input-compact.el-date-editor.el-input{
  width: 98px !important;
}

/* 明细表紧凑行高：与到货验收完全一致 */
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep tbody td.el-table__cell {
  padding: 4px 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 1.35;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep thead th.el-table__cell {
  padding: 6px 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-input--small .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  padding: 0 6px !important;
  font-size: 13px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor--date.el-input--small {
  height: 28px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor--date .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}

/* 批号 / 有效期等可编辑列外层容器 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-edit-wrap{
  text-align: left;
  padding: 0;
}
/* 批号：单行输入 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-batch-wrap{
  width: 100%;
}
/* 有效期：日期选择器与「长期」勾选项同行紧凑排布 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap{
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap .detail-date-expiry,
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap .detail-expiry-date-wrap{
  flex: 1 1 auto;
  min-width: 0;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-long-term-check{
  flex: 0 0 auto;
  margin-left: 0;
  margin-right: 0;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-long-term-check ::v-deep .el-checkbox__label {
  padding-left: 4px;
  font-size: 12px;
}
/* 有效期：避免日历/清空图标压住日期文字 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-expiry{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-expiry.el-date-editor.el-input{
  width: 100% !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-begin-date-wrap{
  width: 100%;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-begin{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-begin.el-date-editor.el-input{
  width: 100% !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__prefix,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__suffix {
  display: none !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__prefix,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__suffix {
  display: none !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
  text-align: center;
  letter-spacing: 0;
}
/* 有值时隐藏灰色占位符（勿改 font-size，避免日期显示异常） */
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor.detail-date-has-value .el-input__inner::placeholder,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor.detail-date-has-value .el-input__inner::-webkit-input-placeholder {
  color: transparent !important;
  opacity: 0 !important;
}

/* 弹窗内表单紧凑布局 */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

/* 仅约束弹窗表头字段；明细表输入框禁止 140 上限 */
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-input,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-select,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-date-picker,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-date-editor{
  width: 140px;
  max-width: 140px;
}
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-input,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-select,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-picker,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-editor,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-input.el-input--small,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-editor.el-input{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}

/* 单据号：列宽适中，过长时省略号，悬停看全文 */
::v-deep .local-modal-content .modal-form-compact .form-item-header-billno .el-input{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-billno ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 供应商：与单据号同宽，过长省略 */
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .el-form-item__content{
  line-height: normal;
  max-width: 162px;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .header-field-supplier-readonly,
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier ::v-deep .header-field-select-compact .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 保留旧 class 兼容（若别处引用） */
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .el-form-item__content{
  line-height: normal;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .header-field-textarea,
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .header-field-select-wide{
  width: 100% !important;
  max-width: 100% !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide ::v-deep .header-field-textarea .el-textarea__inner {
  min-height: 28px !important;
  line-height: 1.45 !important;
  padding: 4px 8px;
  word-break: break-all;
  white-space: pre-wrap;
  resize: none;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide ::v-deep .header-field-select-wide .el-input__inner {
  height: auto !important;
  min-height: 28px;
  line-height: 1.45 !important;
  white-space: normal !important;
  word-break: break-all;
  padding-top: 4px;
  padding-bottom: 4px;
}

/* 缩小所有输入框高度 */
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

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

/* 弹窗内表格：高度由 el-table :height 控制；外层不滚动，表体在表内滚动，合计行贴在表底 */
::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  margin-top: 10px;
  padding-bottom: 4px;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

/* 明细框表头：与耗材产品维护主表一致（冷静灰蓝） */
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

/* 表体横向滚动条与合计行错开（非明细表保留底部内边距） */
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  padding-bottom: 4px;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  padding-bottom: 0 !important;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}

/* 合计行：主表区 + 左侧固定列底部同步，避免被滚动条或固定层盖住 */
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper {
  position: relative;
  z-index: 10 !important;
  background-color: #fff !important;
  margin-top: 0;
  box-shadow: 0 -1px 0 #ebeef5;
  overflow: visible !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper {
  z-index: 11 !important;
  background-color: #fff !important;
  overflow: visible !important;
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
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper td {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
  background-color: #f8fafc !important;
  border-bottom: 1px solid #e2e8f0 !important;
}

/* 弹窗内非明细表滚动条：细 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar{
  width: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-track,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-thumb{
  background: #c1c1c1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对Element UI表格滚动条的通用样式（排除明细表） */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__bar.is-vertical{
  width: 5px !important;
}
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__bar{
  opacity: 1 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__thumb{
  background-color: #c0c4cc !important;
  border-radius: 3px !important;
  min-height: 8px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__thumb:hover{
  background-color: #a8a8a8 !important;
}

/* 弹窗内通用滚动条（勿含 app-container，避免影响主列表） */
::v-deep .local-modal-content *::-webkit-scrollbar,
::v-deep .local-modal-mask *::-webkit-scrollbar{
  width: 5px !important;
  height: 5px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-track,
::v-deep .local-modal-mask *::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 4px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb{
  background: #c0c4cc !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对弹窗内非明细表的表格滚动条 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar{
  width: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb{
  background: #c0c4cc !important;
  border-radius: 3px !important;
  min-width: 4px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

/* 弹窗动画效果 */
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

/* 确保页面容器有相对定位，以便内部弹窗正确定位 */
.app-container {
  position: relative;
}

/* 覆盖弹窗组件的高度 - 调高添加弹窗中的弹窗高度（嵌套明细除外） */
::v-deep .local-modal-content:not(.material-filter-modal--nested) {
  min-height: 95vh !important;
}

/* CK-添加明细：覆盖上方 95vh，避免顶白/撑破 */
::v-deep .inventory-select-mask.inventory-select-full-modal > .local-modal-content {
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
}

::v-deep .purchase-modal-content {
  min-height: 95vh !important;
}

/* 弹窗内非明细表表格滚动条：细 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar {
  width: 5px !important;
  height: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #c0c4cc !important;
  border-radius: 3px !important;
  min-width: 4px !important;
  min-height: 8px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8 !important;
}

/* 主列表表格滚动条：与耗材产品维护一致（固定粗细，不随 hover 加粗） */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  scrollbar-width: thin;
}

/*
 * 明细表：底部横向滚动条 + 合计行（必须放在 5px 通配滚动条规则之后）
 * scoped 内 [data-v-xxx] 优先级高于 unscoped，故在此覆盖
 */
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
  -webkit-appearance: none;
  appearance: none;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

/*
 * RK-添加明细：横向滚动条与修改入库明细表一致（必须放在 5px 细滚动条规则之后）
 */
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
  -webkit-appearance: none;
  appearance: none;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  position: relative;
  z-index: 30 !important;
  background-color: #f1f5f9 !important;
  box-shadow: none !important;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper tr,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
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

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell .cell,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}
/* 明细合计：数量/金额数字 #F53F3F；「合计」汉字保持深色 */
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell .apply-summary-num,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell .apply-summary-num {
  color: #F53F3F !important;
  font-weight: 600 !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell .apply-summary-label,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell .apply-summary-label {
  color: #303133 !important;
  font-weight: 600 !important;
}

.table-header-with-tip { cursor: help; }
.table-header-with-tip .el-icon-question { margin-left: 2px; font-size: 12px; color: #909399; }
/* 表格样式优化（与到货验收一致） */
.el-table {
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 10px;
}

/* 主表格 td 与 hover：与到货验收一致（明细表 apply-detail-table 单独控制行高） */
.el-table:not(.apply-detail-table) td {
  padding: 12px 0;
  color: #606266;
  border-bottom: 1px solid #EBEEF5;
}

.el-table tr:hover > td {
  background-color: #F5F7FA !important;
  transition: all 0.3s;
}

/* 按钮样式：与到货验收一致 */
.el-button--text {
  padding: 0 4px;
}

.el-button--text:hover {
  color: #409EFF;
}

/* 弹窗内表单紧凑布局 */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

/* 仅约束弹窗表头字段；明细表输入框禁止 140 上限 */
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-input,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-select,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-date-picker,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-date-editor{
  width: 140px;
  max-width: 140px;
}
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-input,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-select,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-picker,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-editor,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-input.el-input--small,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-editor.el-input{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}

/* 缩小所有输入框高度 */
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

/* 明细表批次号：单行展示，超出省略，悬停 title / 列 tooltip 看全文 */
.batch-no-text {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.4;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

/* 弹窗内表格：高度由 el-table :height 控制 */
::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  min-height: 0;
  overflow: auto;
  margin-top: 10px;
  padding-bottom: 4px;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

::v-deep .local-modal-content .el-table th {
  font-size: 13px !important;
  font-weight: 600 !important;
  background-color: #f1f5f9 !important;
}

::v-deep .local-modal-content .el-table th .cell {
  font-size: 13px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table thead th {
  background-color: #f1f5f9 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table thead th .cell {
  font-size: 13px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table th.is-leaf {
  background-color: #f1f5f9 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__body-wrapper {
  padding-bottom: 0;
  box-sizing: border-box;
}

::v-deep .local-modal-content .modal-detail-section .el-table__footer-wrapper {
  position: relative;
  z-index: 30 !important;
  background-color: #f1f5f9 !important;
  margin-top: 0;
  box-shadow: none;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table__fixed-footer-wrapper {
  z-index: 31 !important;
  background-color: #f1f5f9 !important;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .el-table__fixed-footer-wrapper td {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-weight: 600 !important;
}

/* 批号 / 生产日期 / 有效期：输入框与日期选择器同一水平线 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-edit-wrap{
  display: flex;
  align-items: center;
  min-height: 32px;
  padding: 2px 0;
}

::v-deep .local-modal-content .modal-detail-section .el-table .detail-field-compact{
  width: 100% !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table .detail-field-compact.el-date-editor.el-input{
  width: 100% !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-field-compact .el-input__inner {
  height: 32px;
  line-height: 32px;
}

::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-field-compact.el-date-editor .el-input__icon {
  line-height: 32px;
}

/* 批次号输入框单独放宽，避免被表单统一 140px 限制 */
.table-wrapper ::v-deep .batch-no-input.el-input {
  width: 100% !important;
  max-width: none !important;
}

.table-wrapper ::v-deep .batch-no-input .el-input__inner {
  min-width: 280px;
}

::v-deep .local-modal-content {
  min-height: 95vh !important;
}

::v-deep .local-modal-content .el-table .el-table__body-wrapper {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.25) rgba(0, 0, 0, 0.06);
}

/* 确保页面容器有相对定位，以便内部弹窗正确定位 */
.app-container {
  position: relative;
}

/* 搜索区域：卡片样式由外层 .form-fields-container.list-query-panel 承担，内层 el-form 不再重复包一层 */
.list-query-panel .el-form {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  background: transparent;
  padding: 0;
  border: none;
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.list-query-panel .el-form .el-row {
  margin-bottom: 8px;
}

.list-query-panel .el-form .el-row:last-child {
  margin-bottom: 0;
}

.list-query-panel .el-form .el-form-item {
  margin-bottom: 0;
}

.list-query-panel .el-form .query-row-first {
  margin-bottom: 10px;
}

.list-query-panel .el-form .query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.list-query-panel .el-form .apply-query-field,
.list-query-panel .el-form .query-row-first-inner .apply-query-input {
  width: 170px;
  flex-shrink: 0;
}

.list-query-panel .el-form .query-row-first-inner .more-search-select-wrap.apply-query-field > * {
  width: 100%;
}

.list-query-panel .el-form .query-row-second .apply-query-field.el-select {
  width: 170px;
}

.list-query-panel .el-form .query-row-first-inner .query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.list-query-panel .el-form .query-row-first-inner .query-actions .el-button + .el-button {
  margin-left: 0;
}

.list-query-panel .el-form .query-row-second {
  margin-bottom: 0;
  margin-top: 0;
  padding-top: 0;
  border-top: none;
}

.list-query-panel .el-form .apply-date-type-group {
  margin-right: 10px;
}

.list-query-panel .el-form .apply-query-date.el-date-editor {
  width: 200px;
}

.list-query-panel .el-form .query-row-second > .el-col > .el-form-item {
  display: block !important;
  width: 100% !important;
  box-sizing: border-box;
  vertical-align: top;
}

.list-query-panel .el-form .query-row-second .el-form-item:not(.query-date-range-form-item) {
  white-space: nowrap;
}

.list-query-panel .el-form .query-row-second .query-date-range-form-item {
  white-space: normal;
}

.list-query-panel .el-form .query-row-second .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  max-width: 100%;
}

.list-query-panel .el-form .query-row-second .el-form-item:not(.query-date-range-form-item) .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.list-query-panel .el-form .query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
}

.list-query-panel .el-form .query-row-second > .query-row-second-inner > .el-form-item {
  display: inline-flex !important;
  width: auto !important;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
  flex: 0 0 auto;
  vertical-align: middle;
}

.list-query-panel .el-form .query-row-second-inner .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.apply-table-panel > .apply-main-table {
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.print-dialog-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  padding-right: 36px;
  box-sizing: border-box;
}
.print-dialog-title-text {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.print-orientation-in-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-weight: normal;
  font-size: 14px;
}
.print-orientation-label {
  color: #606266;
}

::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-cell-fluid-wrap,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-batch-wrap,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-begin-date-wrap {
  width: 100% !important;
  max-width: 100% !important;
  display: block !important;
  box-sizing: border-box;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-cell-fluid-wrap > .el-input,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-cell-fluid-wrap > .el-date-editor {
  width: 100% !important;
  max-width: 100% !important;
}

</style>

<style>
.out-warehouse-print-dialog .print-dialog-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  padding-right: 36px;
  box-sizing: border-box;
}
.out-warehouse-print-dialog .print-dialog-title-text {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.out-warehouse-print-dialog .print-orientation-in-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-weight: normal;
  font-size: 14px;
}
.out-warehouse-print-dialog .print-orientation-label {
  color: #606266;
}

/* 与到货验收页面布局样式保持一致（非 scoped 确保生效） */
.app-container.outWarehouse-apply-page {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 84px);
  height: calc(100vh - 84px);
  max-height: calc(100vh - 84px);
  overflow: hidden;
  box-sizing: border-box;
  padding-top: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-bottom: 8px !important;
}
html body .app-container.outWarehouse-apply-page {
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}

.app-container.outWarehouse-apply-page .local-modal-mask {
  left: -8px;
  right: -8px;
  width: auto;
  position: absolute;
}

.app-container.outWarehouse-apply-page .list-query-panel,
.app-container.outWarehouse-apply-page .list-toolbar {
  flex: 0 0 auto;
}

.app-container.outWarehouse-apply-page .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

.app-container.outWarehouse-apply-page .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

/* 底部分页：与到货验收完全一致 */
html body .app-container.outWarehouse-apply-page .apply-pagination-wrap,
html body .app-container.outWarehouse-apply-page .apply-pagination-wrap.apply-pager-bar {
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

html body .app-container.outWarehouse-apply-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  margin-left: 0 !important;
  padding: 0 !important;
  font-size: 13px;
  color: #606266;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  min-width: 180px;
}

html body .app-container.outWarehouse-apply-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.outWarehouse-apply-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}

html body .app-container.outWarehouse-apply-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}

html body .app-container.outWarehouse-apply-page .apply-pagination-wrap .pagination-container {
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

html body .app-container.outWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  right: auto !important;
  top: auto !important;
  bottom: auto !important;
  left: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  height: 28px !important;
  line-height: 28px !important;
}

/* 主列表表头/行高：与到货验收一致 42px */
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
  font-family: inherit !important;
  box-sizing: border-box !important;
}

html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
  white-space: nowrap !important;
  font-family: inherit !important;
}
/* 明细框「科室 / 仓库 / 金额」表头色（须在通用表头色之后） */
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}


html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
/* 出库单号 / 仓库 / 科室：表头居中，明细左对齐（覆盖 body .cell 的 justify-content:center） */
html body .app-container.outWarehouse-apply-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__body td.apply-col-billno > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-billno > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table td.apply-col-warehouse.el-table__cell > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__body td.apply-col-warehouse > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-warehouse > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table td.apply-col-dept.el-table__cell > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__body td.apply-col-dept > .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-dept > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}
html body .app-container.outWarehouse-apply-page .apply-main-table th.apply-col-billno,
html body .app-container.outWarehouse-apply-page .apply-main-table th.apply-col-warehouse,
html body .app-container.outWarehouse-apply-page .apply-main-table th.apply-col-dept {
  text-align: center !important;
}
html body .app-container.outWarehouse-apply-page .apply-main-table th.apply-col-billno .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table th.apply-col-warehouse .cell,
html body .app-container.outWarehouse-apply-page .apply-main-table th.apply-col-dept .cell {
  display: flex !important;
  width: 100% !important;
  justify-content: center !important;
  text-align: center !important;
}
html body .app-container.outWarehouse-apply-page .apply-main-table td.apply-col-billno .el-button--text {
  justify-content: flex-start !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
}

.app-container.outWarehouse-apply-page .apply-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
}

.app-container.outWarehouse-apply-page .apply-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}

.app-container.outWarehouse-apply-page .apply-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

.app-container.outWarehouse-apply-page .apply-main-table thead th:nth-child(9) .cell {
  white-space: nowrap !important;
}

html body .app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:vertical,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-scrollbar__bar.is-vertical {
  width: 6px !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.app-container.outWarehouse-apply-page .apply-main-table.el-table {
  position: relative;
}

.app-container.outWarehouse-apply-page .apply-main-table th.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table th.el-table-column--selection,
.app-container.outWarehouse-apply-page .apply-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.outWarehouse-apply-page .apply-main-table td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table td.el-table-column--selection {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.outWarehouse-apply-page .apply-main-table th.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table th.el-table-column--selection {
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.el-table__row--striped td.el-table-column--selection {
  background-color: #fafafa !important;
}

.app-container.outWarehouse-apply-page .apply-main-table th.apply-action-col,
.app-container.outWarehouse-apply-page .apply-main-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.outWarehouse-apply-page .apply-main-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.outWarehouse-apply-page .apply-main-table th.apply-action-col {
  right: var(--apply-v-scrollbar, 0px) !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-action-col {
  background-color: #fafafa !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr > td,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr > td .cell {
  transition: none !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr:hover > td,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr:hover > td .cell,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr:hover > td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr:hover > td.apply-action-col {
  background-color: #D6EBFF !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td .cell {
  background-color: #B8DAFF !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col {
  background-color: #A0CBFF !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.apply-select-col,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.el-table-column--selection,
.app-container.outWarehouse-apply-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.outWarehouse-apply-page .apply-main-table .el-table__header th.gutter {
  position: sticky !important;
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-bottom-color: #e2e8f0 !important;
}

.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell {
  padding: 4px 0 !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table tbody td {
  vertical-align: middle;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 1.35;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table thead th.el-table__cell {
  padding: 6px 0 !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-field-input .cell {
  vertical-align: middle;
  padding-top: 4px;
  padding-bottom: 4px;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .cell {
  vertical-align: top;
  text-align: left;
  white-space: normal;
  word-break: break-word;
  padding: 4px 6px;
  line-height: 1.35;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .detail-text-cell-2line {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
  line-height: 1.35;
  max-height: calc(1.35em * 2 + 2px);
}




/* 弹窗明细表：悬停 / 勾选行高亮（与退货申请、到货验收一致） */
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr > td .cell {
  transition: none !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td .cell,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-select-col,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-fixed-column--right,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr:hover > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td .cell,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr.apply-row-selected > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr.apply-row-selected > td {
  background-color: #B8DAFF !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr.apply-row-selected:hover > td,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr.apply-row-selected:hover > td {
  background-color: #A0CBFF !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.el-table-column--selection {
  background-color: #B8DAFF !important;
}

/* OUT-FLUID-INPUTS: 明细输入随列宽，禁止被 140/max-width 卡住 */
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .cell {
  overflow: visible !important;
  padding-left: 4px !important;
  padding-right: 4px !important;
  text-align: left !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-cell-edit-wrap,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-cell-fluid-wrap,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-batch-wrap,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-begin-date-wrap {
  display: block !important;
  width: 100% !important;
  max-width: none !important;
  box-sizing: border-box !important;
  padding: 0 !important;
  text-align: left !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-input,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-date-editor,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-cell-fluid-input,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-batch-input,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry {
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
  display: block !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-input__inner,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-date-editor .el-input__inner {
  width: 100% !important;
  max-width: none !important;
  box-sizing: border-box !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin .el-input__prefix,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin .el-input__suffix,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry .el-input__prefix,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry .el-input__suffix {
  display: none !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin .el-input__inner,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__header-wrapper th .cell,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  white-space: nowrap !important;
  word-break: keep-all !important;
}

/* 弹窗明细区：与到货验收一致（铺满、无圆角卡片边） */
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-table-panel {
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  box-shadow: none !important;
  overflow: visible;
}

/* 弹窗明细表头：与到货验收主列表/明细一致 */
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th.el-table__cell,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th.el-table__cell {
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

.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

.app-container.outWarehouse-apply-page .local-modal-content.apply-modal-root-content {
  position: relative;
  overflow: hidden;
}

/* 外扩抵消 container 边距；四周灰边均为 8px（与到货验收一致） */
.app-container.outWarehouse-apply-page.is-modal-open {
  padding-bottom: 0 !important;
}
.app-container.outWarehouse-apply-page .local-modal-mask:not(.material-filter-mask--nested) {
  left: -8px;
  right: -8px;
  top: -8px;
  bottom: -8px;
  width: auto;
  position: absolute;
  align-items: stretch;
  justify-content: stretch;
  padding: 8px;
  box-sizing: border-box;
  overflow: hidden;
}
.app-container.outWarehouse-apply-page .local-modal-mask > .local-modal-content,
.app-container.outWarehouse-apply-page .local-modal-mask .local-modal-content.apply-modal-root-content {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
  border-radius: 6px !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
  box-sizing: border-box;
}
/* CK-添加明细：锁在 app-container 内，禁止 fixed/100vw 盖住侧栏 */
.app-container.outWarehouse-apply-page > .inventory-select-mask.inventory-select-full-modal.local-modal-mask {
  position: absolute !important;
  left: -8px !important;
  right: -8px !important;
  top: -8px !important;
  bottom: -8px !important;
  width: auto !important;
  height: auto !important;
  max-width: none !important;
  z-index: 2000 !important;
}
.app-container.outWarehouse-apply-page .inventory-select-mask.inventory-select-full-modal > .local-modal-content {
  min-height: 0 !important;
  padding-bottom: 0 !important;
  overflow: hidden !important;
}
/* 横向滚动条贴在表体底部（勿悬浮在分页上方） */
.app-container.outWarehouse-apply-page .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table > .el-table__body-wrapper {
  overflow-x: auto !important;
  overflow-y: auto !important;
}
.app-container.outWarehouse-apply-page .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar {
  height: 12px !important;
  width: 8px !important;
}
.app-container.outWarehouse-apply-page .inventory-select-mask .apply-pagination-wrap {
  flex: 0 0 auto;
  overflow: visible !important;
  position: relative;
  z-index: 5;
}
/* 弹窗表头：inline-flex 保证标签与输入框同一行（与到货验收一致） */
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
  color: #606266;
}

.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}

/* 仓库/科室/总金额：标签黑色；框内显示值 #F53F3F */
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label,
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-header-amount .el-form-item__label {
  color: #303133 !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before {
  content: none !important;
  display: none !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-field-value-accent .el-input__inner,
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-field-value-accent .el-input.is-disabled .el-input__inner,
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-field-value-accent .el-select .el-input__inner,
.app-container.outWarehouse-apply-page .local-modal-content .apply-modal-field-value-accent .el-select .el-input.is-disabled .el-input__inner {
  color: #F53F3F !important;
  font-weight: 600;
  -webkit-text-fill-color: #F53F3F !important;
}

/* 明细表操作列 sticky 右侧：表头「操作」正常显示 */
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-action-col,
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-action-col {
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
  color: #334155 !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-action-col .cell {
  color: #334155 !important;
  font-weight: 600 !important;
  text-align: center !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__footer-wrapper td.apply-action-col {
  position: sticky !important;
  right: 0 !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-action-col {
  background-color: #D6EBFF !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col {
  background-color: #A0CBFF !important;
}

.json-viewer-pre {
  max-height: 520px;
  overflow: auto;
  margin: 0;
  background: #f7f8fa;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 10px;
}

/* 明细变更记录：挂在页面内容框内右侧，不遮顶栏（与到货验收一致） */
.app-container.outWarehouse-apply-page .entry-change-log-drawer-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 30;
  display: flex;
  justify-content: flex-end;
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-panel {
  width: 720px;
  max-width: 92%;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -2px 0 12px rgba(0, 0, 0, 0.12);
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-close {
  font-size: 16px;
  color: #909399;
  cursor: pointer;
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-close:hover {
  color: #409EFF;
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px 16px;
  box-sizing: border-box;
}
.app-container.outWarehouse-apply-page .entry-change-log-drawer-footer {
  flex-shrink: 0;
  padding: 12px 16px;
  text-align: center;
  border-top: 1px solid #ebeef5;
  background: #fff;
}

/* 数量/金额/价格 表头强调色 */
html body .app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent,
html body .app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent.el-table__cell,
html body .app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent .cell {
  color: #513AEF !important;
}

/* 数量输入居中；金额/价格单元格居中 */
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .detail-qty-input-center .el-input__inner {
  text-align: center !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table td.el-table__cell .cell {
  box-sizing: border-box;
}

/* 批号/生产日期/有效期：纯文本展示，白底透明、无灰框 */
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table td.detail-col-plain-text,
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table td.detail-col-plain-text .cell {
  background-color: #fff !important;
}
.app-container.outWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .detail-plain-text {
  display: inline-block;
  width: 100%;
  background: transparent;
  border: none;
  color: #606266;
  line-height: 28px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
